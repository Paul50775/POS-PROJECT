
const express = require("express");
const router = express.Router();
const pool = require("../db");
const adminMiddleware = require("../middleware/adminMiddleware");

// GET PRODUCT BY BARCODE
router.get("/barcode/:barcode", async (req, res) => {
  try {
    const barcode = req.params.barcode.trim();

    if (!barcode) {
      return res.status(400).json({
        message: "Barcode is required.",
      });
    }

    const result = await pool.query(
      "SELECT * FROM products WHERE barcode = $1",
      [barcode]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Barcode lookup error:", error.message);

    res.status(500).json({
      message: "Failed to find product.",
    });
  }
});



// GET ALL PRODUCTS (ADMIN AND PRICING OFFICE)
router.get("/", async (req, res) => {
  try {
    if (!["Admin", "Pricing Office"].includes(req.user?.role)) {
      return res.status(403).json({
        message: "You are not authorized to view products.",
      });
    }

    const result = await pool.query(
      "SELECT * FROM products ORDER BY id DESC"
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Fetch products error:", error.message);

    res.status(500).json({
      message: "Failed to fetch products.",
    });
  }
});


// UPDATE SELLING PRICE (ADMIN AND PRICING OFFICE)
router.patch("/:id/price", async (req, res) => {
  try {
    if (!["Admin", "Pricing Office"].includes(req.user?.role)) {
      return res.status(403).json({
        message: "You are not authorized to update selling prices.",
      });
    }

    const productId = Number(req.params.id);
    const { price } = req.body;

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        message: "Please provide a valid product ID and selling price.",
      });
    }

    const result = await pool.query(
      "UPDATE products SET price = $1 WHERE id = $2 RETURNING *",
      [Number(price), productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Update selling price error:", error.message);

    res.status(500).json({
      message: "Failed to update selling price.",
    });
  }
});


// RESTOCK PRODUCTS (ADMIN AND PRICING OFFICE)
router.patch("/:id/stock", async (req, res) => {
  try {
    if (!["Admin", "Pricing Office"].includes(req.user?.role)) {
      return res.status(403).json({
        message: "You are not authorized to restock products.",
      });
    }

    const productId = Number(req.params.id);
    const { quantity } = req.body;

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) <= 0
    ) {
      return res.status(400).json({
        message: "Please provide a valid product ID and restock quantity.",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET stock = stock + $1
       WHERE id = $2
       RETURNING *`,
      [Number(quantity), productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Restock product error:", error.message);

    res.status(500).json({
      message: "Failed to restock product.",
    });
  }
});


// ADD A PRODUCT (ADMIN ONLY)
router.post("/", async (req, res) => {
  if (!["Admin", "Pricing Office"].includes(req.user?.role)) {
    return res.status(403).json({
      message: "Only Admin and Pricing Office can add products.",
    });
  }

  try {
    const {
      name,
      barcode,
      price,
      costPrice,
      stock,
      category,
      expiryDate,
      supplierName,
      supplierPhone,
      supplierEmail,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof barcode !== "string" ||
      !barcode.trim() ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      costPrice === undefined ||
      !Number.isFinite(Number(costPrice)) ||
      Number(costPrice) < 0 ||
      stock === undefined ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        message: "Please provide valid product details.",
      });
    }

    const result = await pool.query(
      `INSERT INTO products
      (name, barcode, price, cost_price, stock, category,
       expiry_date, supplier_name, supplier_phone, supplier_email)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        name.trim(),
        barcode.trim(),
        Number(price),
        Number(costPrice),
        Number(stock),
        category || null,
        expiryDate || null,
        supplierName || null,
        supplierPhone || null,
        supplierEmail || null,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "A product with this barcode already exists.",
      });
    }

    console.error("Add product error:", error.message);

    res.status(500).json({
      message: "Failed to add product.",
    });
  }
});

// UPDATE A PRODUCT (ADMIN ONLY)
router.put("/:id", adminMiddleware, async (req, res) => {
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const {
      name,
      barcode,
      price,
      costPrice,
      stock,
      category,
      expiryDate,
      supplierName,
      supplierPhone,
      supplierEmail,
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof barcode !== "string" ||
      !barcode.trim() ||
      price === undefined ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      costPrice === undefined ||
      !Number.isFinite(Number(costPrice)) ||
      Number(costPrice) < 0 ||
      stock === undefined ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        message: "Please provide valid product details.",
      });
    }

    const result = await pool.query(
      `UPDATE products SET
        name = $1,
        barcode = $2,
        price = $3,
        cost_price = $4,
        stock = $5,
        category = $6,
        expiry_date = $7,
        supplier_name = $8,
        supplier_phone = $9,
        supplier_email = $10
       WHERE id = $11
       RETURNING *`,
      [
        name.trim(),
        barcode.trim(),
        Number(price),
        Number(costPrice),
        Number(stock),
        category || null,
        expiryDate || null,
        supplierName || null,
        supplierPhone || null,
        supplierEmail || null,
        productId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "A product with this barcode already exists.",
      });
    }

    console.error("Update product error:", error.message);

    res.status(500).json({
      message: "Failed to update product.",
    });
  }
});

// RESET INVENTORY (ADMIN ONLY)
router.delete("/reset/all", adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      "UPDATE products SET stock = 0 RETURNING *"
    );

    res.json({
      message: "Inventory stock reset successfully.",
      products: result.rows,
    });
  } catch (error) {
    console.error("Reset inventory error:", error.message);

    res.status(500).json({
      message: "Failed to reset inventory.",
    });
  }
});

// DELETE A PRODUCT (ADMIN AND PRICING OFFICE)
router.delete("/:id", async (req, res) => {
  if (!["Admin", "Pricing Office"].includes(req.user?.role)) {
    return res.status(403).json({
      message: "Only Admin and Pricing Office can delete products.",
    });
  }
  try {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      "DELETE FROM products WHERE id = $1 RETURNING id",
      [productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    res.json({
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Delete product error:", error.message);

    if (error.code === "23503") {
      return res.status(409).json({
        message: "This product cannot be deleted because it is linked to existing sales.",
      });
    }

    res.status(500).json({
      message: "Failed to delete product.",
    });
  }
});

module.exports = router;
