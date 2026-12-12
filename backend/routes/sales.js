
const express = require("express");
const router = express.Router();
const pool = require("../db");

// CREATE A SALE (CASHIERS ONLY)
router.post("/", async (req, res) => {
  console.log("SALE USER:", req.user);

  if (!req.user || !["Admin", "Cashier"].includes(req.user.role)) {
    return res.status(403).json({
      message: "Only Admins and Cashiers can process sales.",
    });
  }

  const {
    customerName,
    paymentMethod,
    discount = 0,
    amountPaid,
    items,
  } = req.body;

  let client;
  let transactionStarted = false;

  try {
    if (
      !["Cash", "Card", "Mobile Money"].includes(paymentMethod) ||
      !Array.isArray(items) ||
      items.length === 0 ||
      amountPaid === undefined
    ) {
      return res.status(400).json({
        message: "Please provide valid sale details.",
      });
    }

    // Validate all items before starting the transaction
    const requestedQuantities = new Map();

    for (const item of items) {
      const productId = Number(item?.productId);
      const quantity = Number(item?.quantity);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity.",
        });
      }

      requestedQuantities.set(
        productId,
        (requestedQuantities.get(productId) || 0) + quantity
      );
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // Generate a unique receipt number
    await client.query("SELECT pg_advisory_xact_lock(12345)");

    const receiptResult = await client.query(`
      SELECT
        'TEST-' || (
          COALESCE(
            MAX(
              NULLIF(
                regexp_replace(receipt_number, '[^0-9]', '', 'g'),
                ''
              )::INTEGER
            ),
            1000
          ) + 1
        ) AS next_receipt
      FROM sales
    `);

    const serverReceiptNumber = receiptResult.rows[0].next_receipt;

    let subtotal = 0;
    const saleItems = [];

    // Check stock and calculate subtotal
    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);

      const result = await client.query(
        "SELECT * FROM products WHERE id = $1 FOR UPDATE",
        [productId]
      );

      if (result.rows.length === 0) {
        throw new Error(`Product ${productId} not found.`);
      }

      const product = result.rows[0];

      if (
        Number(product.stock) <
        requestedQuantities.get(productId)
      ) {
        throw new Error(`Insufficient stock for ${product.name}.`);
      }

      const itemSubtotal = Number(product.price) * quantity;

      subtotal += itemSubtotal;

      saleItems.push({
        productId: product.id,
        productName: product.name,
        price: Number(product.price),
        costPrice: Number(product.cost_price),
        quantity,
        subtotal: itemSubtotal,
      });
    }

    const discountAmount = Number(discount);
    const paid = Number(amountPaid);
    const total = subtotal - discountAmount;

    if (
      !Number.isFinite(discountAmount) ||
      discountAmount < 0 ||
      discountAmount > subtotal ||
      !Number.isFinite(paid) ||
      paid < total
    ) {
      throw new Error("Invalid discount or insufficient payment.");
    }

    const changeAmount = paid - total;

    // Save sale
    const saleResult = await client.query(
      `INSERT INTO sales (
        receipt_number,
        cashier_id,
        customer_name,
        payment_method,
        subtotal,
        discount,
        total,
        amount_paid,
        change_amount
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        serverReceiptNumber,
        req.user.id,
        customerName || "Walk-in Customer",
        paymentMethod,
        subtotal,
        discountAmount,
        total,
        paid,
        changeAmount,
      ]
    );

    const saleId = saleResult.rows[0].id;

    // Save sale items and reduce stock
    for (const item of saleItems) {
      await client.query(
        `INSERT INTO sale_items (
          sale_id,
          product_id,
          product_name,
          price,
          cost_price,
          quantity,
          subtotal
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          saleId,
          item.productId,
          item.productName,
          item.price,
          item.costPrice,
          item.quantity,
          item.subtotal,
        ]
      );

      await client.query(
        "UPDATE products SET stock = stock - $1 WHERE id = $2",
        [item.quantity, item.productId]
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    res.status(201).json({
      message: "Sale completed successfully.",
      sale: saleResult.rows[0],
      items: saleItems,
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Create sale error:", error.message);

    const status =
      error.code === "23505" ? 409 :
      error.message.includes("not found") ||
      error.message.includes("Insufficient") ||
      error.message.includes("Invalid") ? 400 : 500;

    res.status(status).json({
      message:
        status === 500
          ? "Failed to complete sale."
          : error.message,
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// GET ITEMS FOR A PARTICULAR SALE (ADMIN & ACCOUNTS)
router.get("/:id/items", async (req, res) => {
  if (!["Admin", "Accounts"].includes(req.user.role)) {
    return res.status(403).json({
      message: "Access denied.",
    });
  }

  try {
    const saleId = Number(req.params.id);

    if (!Number.isInteger(saleId) || saleId <= 0) {
      return res.status(400).json({
        message: "Invalid sale ID.",
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM sale_items
       WHERE sale_id = $1
       ORDER BY id ASC`,
      [saleId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Fetch sale items error:", error.message);

    res.status(500).json({
      message: "Failed to fetch sale items.",
    });
  }
});

// RESTORE FULL DATABASE BACKUP (ADMIN ONLY)
router.post("/backup/restore", async (req, res) => {
  if (req.user.role !== "Admin") {
    return res.status(403).json({
      message: "Only Admin can restore a backup.",
    });
  }

  const { products, sales, saleItems } = req.body;

  if (
    !Array.isArray(products) ||
    !Array.isArray(sales) ||
    !Array.isArray(saleItems)
  ) {
    return res.status(400).json({
      message: "Invalid backup file.",
    });
  }

  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    await client.query("DELETE FROM sale_items");
    await client.query("DELETE FROM sales");
    await client.query("DELETE FROM products");

    // Restore products
    for (const product of products) {
      await client.query(
        `INSERT INTO products (
          id, name, barcode, price, cost_price, stock,
          category, expiry_date, supplier_name,
          supplier_phone, supplier_email
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          product.id,
          product.name,
          product.barcode,
          product.price,
          product.cost_price,
          product.stock,
          product.category,
          product.expiry_date,
          product.supplier_name,
          product.supplier_phone,
          product.supplier_email,
        ]
      );
    }

    // Restore sales
    for (const sale of sales) {
      await client.query(
        `INSERT INTO sales (
          id, receipt_number, cashier_id, customer_name,
          payment_method, subtotal, discount, total,
          amount_paid, change_amount, sale_date
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          sale.id,
          sale.receipt_number,
          sale.cashier_id,
          sale.customer_name,
          sale.payment_method,
          sale.subtotal,
          sale.discount,
          sale.total,
          sale.amount_paid,
          sale.change_amount,
          sale.sale_date,
        ]
      );
    }

    // Restore sale items
    for (const item of saleItems) {
      await client.query(
        `INSERT INTO sale_items (
          id, sale_id, product_id, product_name,
          price, cost_price, quantity, subtotal
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          item.id,
          item.sale_id,
          item.product_id,
          item.product_name,
          item.price,
          item.cost_price,
          item.quantity,
          item.subtotal,
        ]
      );
    }

    // Reset PostgreSQL ID sequences
    for (const table of ["products", "sales", "sale_items"]) {
      await client.query(
        `SELECT setval(
          pg_get_serial_sequence('${table}', 'id'),
          COALESCE((SELECT MAX(id) FROM ${table}), 1),
          EXISTS(SELECT 1 FROM ${table})
        )`
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    res.json({
      message: "Database restored successfully.",
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Restore error:", error.message);

    res.status(500).json({
      message: "Restore failed. Database changes were rolled back.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// FULL DATABASE BACKUP (ADMIN ONLY)
router.get("/backup/full", async (req, res) => {
  if (req.user.role !== "Admin") {
    return res.status(403).json({
      message: "Only Admin can download a full backup.",
    });
  }

  try {
    const productsResult = await pool.query(
      "SELECT * FROM products ORDER BY id ASC"
    );

    const salesResult = await pool.query(`
      SELECT
        sales.*,
        users.username AS cashier_name
      FROM sales
      LEFT JOIN users ON sales.cashier_id = users.id
      ORDER BY sales.id ASC
    `);

    const saleItemsResult = await pool.query(
      "SELECT * FROM sale_items ORDER BY id ASC"
    );

    res.json({
      backupVersion: 2,
      backupDate: new Date().toISOString(),
      products: productsResult.rows,
      sales: salesResult.rows,
      saleItems: saleItemsResult.rows,
    });
  } catch (error) {
    console.error("Backup error:", error.message);

    res.status(500).json({
      message: "Backup failed.",
    });
  }
});

// GET ALL SALES (ADMIN & ACCOUNTS)
router.get("/", async (req, res) => {
  if (!["Admin", "Accounts"].includes(req.user.role)) {
    return res.status(403).json({
      message: "Access denied.",
    });
  }

  try {
    const result = await pool.query(`
      SELECT
        sales.*,
        users.username AS cashier_name
      FROM sales
      LEFT JOIN users ON sales.cashier_id = users.id
      ORDER BY sales.sale_date DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error("Fetch sales error:", error.message);

    res.status(500).json({
      message: "Failed to fetch sales.",
    });
  }
});

module.exports = router;
