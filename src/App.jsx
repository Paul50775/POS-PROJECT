import { useEffect, useState, useRef } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import products from "./data/products";
import "./App.css";
import Login from "./Login";
import Dashboard from "./components/Dashboard";
import UserManagement from "./components/UserManagement";
import ProductSection from "./components/ProductSection";
import CashierCart from "./components/CashierCart";
import PaymentSection from "./components/PaymentSection";
import Receipt from "./components/Receipt";

import { API_URL } from "./api";


function App() {
  const barcodeInputRef = useRef(null);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [showUserManagement, setShowUserManagement] = useState(false);

  useEffect(() => {
  if (loggedInUser) {
    setCashierName(loggedInUser.username);
  }
}, [loggedInUser]);
  const [barcode, setBarcode] = useState("");
  const [showProductForm, setShowProductForm] = useState(false);
  const [newProduct, setNewProduct] = useState({
  name: "",
  barcode: "",
  price: "",
  costPrice: "",
  stock: "",
  category: "Drinks",
  expiryDate: "",
  supplierName: "",
  supplierPhone: "",
  supplierEmail: "",
});
const [saleItems, setSaleItems] = useState([]);
const [amountPaid, setAmountPaid] = useState("");
const [showReceipt, setShowReceipt] = useState(false);
const [search, setSearch] = useState("");
const [salesSearch, setSalesSearch] = useState("");
const [salesDate, setSalesDate] = useState("");
const [salesStartDate, setSalesStartDate] = useState("");
const [salesEndDate, setSalesEndDate] = useState("");
const [selectedCategory, setSelectedCategory] = useState("All");
const [paymentMethod, setPaymentMethod] = useState("Cash");
const [salesPaymentFilter, setSalesPaymentFilter] = useState("All");
const [discount, setDiscount] = useState("");
const [cashierName, setCashierName] = useState("");
const [customerName, setCustomerName] = useState("");
const [saleDate, setSaleDate] = useState("");
const [receiptNumber, setReceiptNumber] = useState(() => {
  const savedReceiptNumber = localStorage.getItem("receiptNumber");

  return savedReceiptNumber
    ? Number(savedReceiptNumber)
    : 1001;
});
const [salesHistory, setSalesHistory] = useState(() => {
  const savedSales = localStorage.getItem("salesHistory");

  return savedSales
    ? JSON.parse(savedSales)
    : [];
});
const [saleCompleted, setSaleCompleted] = useState(false);
const [stockHistory, setStockHistory] = useState(() => {
  const savedHistory = localStorage.getItem("stockHistory");
  return savedHistory ? JSON.parse(savedHistory) : [];
});

const [stockHistorySearch, setStockHistorySearch] = useState("");
const [stockHistoryDate, setStockHistoryDate] = useState("");
const [inventory, setInventory] = useState([]);
// LOAD PRODUCTS FROM DATABASE
useEffect(() => {
  if (!["Admin", "Pricing Office"].includes(loggedInUser?.role)) {
  return;
}

  const loadProducts = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/api/products`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error("Failed to load products:", data.message);
        return;
      }

      setInventory(
        data.map((product) => ({
          ...product,
          price: Number(product.price),
          costPrice: Number(product.cost_price),
          stock: Number(product.stock),
          expiryDate: product.expiry_date,
          supplierName: product.supplier_name,
          supplierPhone: product.supplier_phone,
          supplierEmail: product.supplier_email,
        }))
      );
    } catch (error) {
      console.error("Product loading error:", error);
    }
  };

  loadProducts();
}, [loggedInUser]);
useEffect(() => {
  localStorage.setItem("inventory", JSON.stringify(inventory));
}, [inventory]);

useEffect(() => {
  localStorage.setItem("stockHistory", JSON.stringify(stockHistory));
}, [stockHistory]);

useEffect(() => {
  localStorage.setItem("salesHistory", JSON.stringify(salesHistory));
}, [salesHistory]);

// LOAD SALES HISTORY FROM DATABASE
useEffect(() => {
  if (!["Admin", "Accounts"].includes(loggedInUser?.role)) {
  return;
}

  const loadSalesHistory = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch("http://localhost:5000/api/sales", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const salesData = await response.json();

      if (!response.ok) {
        console.error("Failed to load sales:", salesData.message);
        return;
      }

      const salesWithItems = await Promise.all(
        salesData.map(async (sale) => {
          const itemsResponse = await fetch(
            `http://localhost:5000/api/sales/${sale.id}/items`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          const itemsData = await itemsResponse.json();

          return {
            id: sale.id,
            receiptNumber: sale.receipt_number,
            date: new Date(sale.sale_date).toLocaleString(),
            cashier: sale.cashier_name || "Not provided",
            customer: sale.customer_name || "Walk-in Customer",
            paymentMethod: sale.payment_method,
            total: Number(sale.total),
            discount: Number(sale.discount),
            amountPaid: Number(sale.amount_paid),
            change: Number(sale.change_amount),

            items: itemsResponse.ok
              ? itemsData.map((item) => ({
                  id: item.product_id,
                  name: item.product_name,
                  price: Number(item.price),
                  costPrice: Number(item.cost_price),
                  quantity: Number(item.quantity),
                  subtotal: Number(item.subtotal),
                }))
              : [],
          };
        })
      );

      setSalesHistory(salesWithItems);
    } catch (error) {
      console.error("Sales history loading error:", error);
    }
  };

  loadSalesHistory();
}, [loggedInUser]);

useEffect(() => {
  localStorage.setItem("receiptNumber", receiptNumber);
}, [receiptNumber]);

  const categories = [
    "All",
    "Drinks",
    "Food",
    "Bakery",
    "Snacks",
  ];

  const today = new Date();
today.setHours(0, 0, 0, 0);

const getExpiryStatus = (expiryDate) => {
  if (!expiryDate) {
    return "No expiry date";
  }

  const expiry = new Date(`${expiryDate}T00:00:00`);

  if (Number.isNaN(expiry.getTime())) {
    return "Invalid expiry date";
  }

  if (expiry < today) {
    return "Expired";
  }

  const daysLeft = Math.ceil(
    (expiry - today) / (1000 * 60 * 60 * 24)
  );

  if (daysLeft <= 7) {
    return `Expires in ${daysLeft} day(s)`;
  }

  return "Good";
};

const expiredProductsCount = inventory.filter(
  (product) => getExpiryStatus(product.expiryDate) === "Expired"
).length;

const expiringSoonCount = inventory.filter((product) =>
  getExpiryStatus(product.expiryDate).startsWith("Expires in")
).length;

const todaysSales = salesHistory.filter(
  (sale) =>
    new Date(sale.date).toDateString() ===
    new Date().toDateString()
);

const todaysTransactionCount = todaysSales.length;

const todaysRevenue = todaysSales.reduce(
  (sum, sale) => sum + (sale.total || 0),
  0
);

const todaysProfit = todaysSales.reduce(
  (sum, sale) =>
    sum +
    (sale.items || []).reduce(
      (itemProfit, item) =>
        itemProfit +
        ((item.price || 0) - (item.costPrice || 0)) *
          (item.quantity || 0),
      0
    ),
  0
);

 const filteredProducts = inventory.filter((product) => {
  return (
    selectedCategory === "All" ||
    product.category === selectedCategory
  );
});

  const total = saleItems.reduce(
  (sum, item) => sum + item.price * item.quantity,
  0
);

const discountAmount = Math.min(
  Math.max(Number(discount) || 0, 0),
  total
);

const finalTotal = total - discountAmount;

const change = Number(amountPaid) - finalTotal;

const bestSellingProducts = salesHistory
  .flatMap((sale) => sale.items)
  .reduce((result, item) => {
    const existing = result.find(
      (product) => product.id === item.id
    );

    if (existing) {
      existing.quantity += item.quantity;
    } else {
      result.push({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
      });
    }

    return result;
  }, [])
  .sort((a, b) => b.quantity - a.quantity)
  .slice(0, 5);

const addProductToSale = (product) => {
  if (getExpiryStatus(product.expiryDate) === "Expired") {
    alert(`${product.name} has expired and cannot be sold.`);
    return;
  }

  if (product.stock <= 0) {
    alert(`${product.name} is out of stock and cannot be sold.`);
    return;
  }

  const existingItem = saleItems.find(
    (item) => item.id === product.id
  );

  const currentQuantity = existingItem
    ? existingItem.quantity
    : 0;

  if (currentQuantity >= product.stock) {
    alert("Not enough stock available!");
    return;
  }

  if (existingItem) {
    setSaleItems(
      saleItems.map((item) =>
        item.id === product.id
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item
      )
    );
  } else {
    setSaleItems([
      ...saleItems,
      {
        ...product,
        quantity: 1,
      },
    ]);
  }
};

  
const addProduct = async () => {
  if (!barcode.trim()) {
    alert("Please enter or scan a barcode");
    return;
  }

  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `http://localhost:5000/api/products/barcode/${encodeURIComponent(barcode)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const product = await response.json();

    if (!response.ok) {
      alert(product.message || "Product not found");
      return;
    }

    addProductToSale({
      ...product,
      costPrice: Number(product.cost_price),
      expiryDate: product.expiry_date,
    });

    setBarcode("");
  } catch (error) {
    alert("Could not connect to the server.");
  } finally {
    barcodeInputRef.current?.focus();
  }
};


const updateProductPrice = async (productId, newPrice) => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `http://localhost:5000/api/products/${productId}/price`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ price: Number(newPrice) }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to update selling price.");
      return;
    }

    setInventory((prev) =>
      prev.map((product) =>
        product.id === productId ? data : product
      )
    );

    alert("Selling price updated successfully.");
  } catch (error) {
    console.error("Price update error:", error);
    alert("Could not update selling price.");
  }
};

const deleteProduct = async (productId) => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `http://localhost:5000/api/products/${productId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to delete product.");
      return;
    }

    setInventory((prev) =>
      prev.filter((product) => product.id !== productId)
    );

    alert("Product deleted successfully.");
  } catch (error) {
    console.error("Delete product error:", error);
    alert("Could not connect to the server.");
  }
};


const saveNewProduct = async () => {
  if (
    !newProduct.name.trim() ||
    !newProduct.barcode.trim() ||
    newProduct.price === "" ||
    newProduct.costPrice === "" ||
    newProduct.stock === ""
  ) {
    alert("Please fill in all product fields.");
    return;
  }

  const price = Number(newProduct.price);
  const costPrice = Number(newProduct.costPrice);
  const stock = Number(newProduct.stock);

  if (
    !Number.isFinite(price) ||
    !Number.isFinite(costPrice) ||
    !Number.isInteger(stock) ||
    price <= 0 ||
    costPrice < 0 ||
    stock < 0
  ) {
    alert("Enter valid prices and a whole-number stock quantity.");
    return;
  }

  const barcodeValue = newProduct.barcode.trim();

  if (inventory.some(
    (product) => String(product.barcode) === barcodeValue
  )) {
    alert("A product with this barcode already exists.");
    return;
  }

  try {
    const token = localStorage.getItem("token");

    const response = await fetch("http://localhost:5000/api/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: newProduct.name.trim(),
        barcode: barcodeValue,
        price,
        costPrice,
        stock,
        category: newProduct.category,
        expiryDate: newProduct.expiryDate || null,
        supplierName: newProduct.supplierName.trim(),
        supplierPhone: newProduct.supplierPhone.trim(),
        supplierEmail: newProduct.supplierEmail.trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to save product.");
      return;
    }

    const productsResponse = await fetch(
      "http://localhost:5000/api/products",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const productsData = await productsResponse.json();

    if (!productsResponse.ok) {
      alert("Product saved, but inventory could not be refreshed. Reload the page.");
      return;
    }

    setInventory(productsData.map((product) => ({
      ...product,
      price: Number(product.price),
      costPrice: Number(product.cost_price),
      stock: Number(product.stock),
      expiryDate: product.expiry_date,
      supplierName: product.supplier_name,
      supplierPhone: product.supplier_phone,
      supplierEmail: product.supplier_email,
    })));

    setNewProduct({
      name: "",
      barcode: "",
      price: "",
      costPrice: "",
      stock: "",
      category: "Drinks",
      expiryDate: "",
      supplierName: "",
      supplierPhone: "",
      supplierEmail: "",
    });

    setShowProductForm(false);
    alert("Product saved to database successfully!");
  } catch (error) {
    alert("Could not connect to the server.");
  }
};


   const increaseQuantity = (id) => {
  const item = saleItems.find((item) => item.id === id);
  const product = inventory.find((product) => product.id === id);

  if (item.quantity >= product.stock) {
    alert("Not enough stock available!");
    return;
  }

  setSaleItems(
    saleItems.map((item) =>
      item.id === id
        ? {
            ...item,
            quantity: item.quantity + 1,
          }
        : item
    )
  );
};

const restockProduct = async (id) => {
  const confirmed = window.confirm(
    "Do you want to restock this product?"
  );

  if (!confirmed) return;

  const amount = Number(
    prompt("How many units are you adding to stock?")
  );

  if (!Number.isInteger(amount) || amount <= 0) {
    alert("Please enter a valid whole number greater than zero.");
    return;
  }

  const product = inventory.find((item) => item.id === id);

  if (!product) {
    alert("Product not found.");
    return;
  }

  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `http://localhost:5000/api/products/${id}/stock`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          quantity: amount,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Failed to restock product.");
      return;
    }

    setInventory((currentInventory) =>
      currentInventory.map((item) =>
        item.id === id
          ? { ...item, stock: Number(data.stock) }
          : item
      )
    );

    setStockHistory((history) => [
      ...history,
      {
        id: Date.now(),
        productId: product.id,
        productName: product.name,
        quantityAdded: amount,
        date: new Date().toLocaleString(),
      },
    ]);

    alert(
      `${amount} units of ${product.name} restocked successfully!`
    );
  } catch (error) {
    console.error("Restock error:", error);
    alert("Could not connect to the server.");
  }
};


    const decreaseQuantity = (id) => {
  setSaleItems(
    saleItems
      .map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: item.quantity - 1,
            }
          : item
      )
      .filter((item) => item.quantity > 0)
  );
};

    const removeItem = (id) => {
  setSaleItems(
    saleItems.filter((item) => item.id !== id)
  );
};



const startNewSale = () => {
  setSaleItems([]);
  setAmountPaid("");
  setBarcode("");
  setShowReceipt(false);
  setPaymentMethod("Cash");
  setDiscount("");
  setCashierName("");
  setCustomerName("");
  setSaleDate("");
  setSaleCompleted(false);
  setReceiptNumber((number) => number + 1);
};


const exportSalesHistory = () => {
  if (salesHistory.length === 0) {
    alert("No sales to export.");
    return;
  }

  const headers = [
    "Receipt Number",
    "Date",
    "Cashier",
    "Customer",
    "Payment Method",
    "Total",
    "Items Sold",
  ];

  const rows = salesHistory.map((sale) => [
    sale.receiptNumber,
    sale.date,
    sale.cashier || "Not provided",
    sale.customer || "Walk-in Customer",
    sale.paymentMethod,
    sale.total.toFixed(2),
    sale.items.reduce(
      (sum, item) => sum + item.quantity,
      0
    ),
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "sales-history.csv";
  link.click();

  URL.revokeObjectURL(url);
};

useEffect(() => {
  const lastBackupDate = localStorage.getItem("lastBackupDate");

  if (!lastBackupDate || loggedInUser?.role !== "Admin") {
    return;
  }

  const daysSinceBackup =
    (Date.now() - new Date(lastBackupDate).getTime()) /
    (1000 * 60 * 60 * 24);

  if (daysSinceBackup >= 7) {
    alert("Reminder: It has been 7 days or more since your last backup. Please download a backup.");
  }
}, [loggedInUser]);

const exportBackup = async () => {
  try {
    const response = await fetch(
      "http://localhost:5000/api/sales/backup/full",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${loggedInUser.token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Backup failed.");
    }

    // Include locally stored stock history and receipt counter
    data.stockHistory = stockHistory;
    data.receiptNumber = receiptNumber;

    const file = new Blob(
      [JSON.stringify(data, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = `excellent-mall-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;

    link.click();

    URL.revokeObjectURL(url);

    localStorage.setItem("lastBackupDate", new Date().toISOString());

    alert("Full database backup downloaded successfully!");
  } catch (error) {
    alert(error.message);
  }
};



const restoreBackup = async (event) => {
  const file = event.target.files[0];

  if (!file) return;

  try {
    const data = JSON.parse(await file.text());

    if (
      data.backupVersion !== 2 ||
      !Array.isArray(data.products) ||
      !Array.isArray(data.sales) ||
      !Array.isArray(data.saleItems) ||
      !Array.isArray(data.stockHistory) ||
      !Number.isInteger(data.receiptNumber)
    ) {
      alert("Invalid or unsupported backup file.");
      return;
    }

    const confirmed = window.confirm(
      "WARNING: This will replace all current products and sales in the database with the backup data. Continue?"
    );

    if (!confirmed) return;

    const response = await fetch(
      "http://localhost:5000/api/sales/backup/restore",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${loggedInUser.token}`,
        },
        body: JSON.stringify(data),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Restore failed.");
    }

    // Restore local stock history and receipt number
    setStockHistory(data.stockHistory);
    setReceiptNumber(data.receiptNumber);

    localStorage.setItem(
      "stockHistory",
      JSON.stringify(data.stockHistory)
    );

    localStorage.setItem(
      "receiptNumber",
      JSON.stringify(data.receiptNumber)
    );

    alert("Database restored successfully! The app will now refresh.");

    window.location.reload();
  } catch (error) {
    alert(error.message || "Could not restore backup.");
  } finally {
    event.target.value = "";
  }
};

const exportInventory = () => {
  const headers = [
    "Product ID",
    "Barcode",
    "Product Name",
    "Category",
    "Price",
    "Stock",
  ];

  const rows = inventory.map((product) => [
    product.id,
    product.barcode,
    product.name,
    product.category,
    product.price.toFixed(2),
    product.stock,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "inventory.csv";
  link.click();

  URL.revokeObjectURL(url);
};

const exportStockHistory = () => {
  if (stockHistory.length === 0) {
    alert("No stock history to export.");
    return;
  }

  const headers = [
    "Date",
    "Product ID",
    "Product Name",
    "Quantity Added",
  ];

  const rows = stockHistory.map((movement) => [
    movement.date,
    movement.productId,
    movement.productName,
    movement.quantityAdded,
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        )
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "stock-history.csv";
  link.click();

  URL.revokeObjectURL(url);
};

const clearStockHistory = () => {
  if (stockHistory.length === 0) {
    alert("Stock history is already empty.");
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to clear all stock movement history?"
  );

  if (confirmed) {
    setStockHistory([]);
  }
};

const resetStockHistoryFilters = () => {
  setStockHistorySearch("");
  setStockHistoryDate("");
};

const totalUnitsRestocked = stockHistory.reduce(
  (total, movement) => total + movement.quantityAdded,
  0
);

const totalRestockTransactions = stockHistory.length;

const averageRestockQuantity =
  totalRestockTransactions === 0
    ? 0
    : (totalUnitsRestocked / totalRestockTransactions).toFixed(1);

const restockTotalsByProduct = stockHistory.reduce(
  (totals, movement) => {
    const existing = totals.find(
      (item) => item.productId === movement.productId
    );

    if (existing) {
      existing.quantity += movement.quantityAdded;
    } else {
      totals.push({
        productId: movement.productId,
        productName: movement.productName,
        quantity: movement.quantityAdded,
      });
    }

    return totals;
  },
  []
);

const restockSuggestions = inventory
  .filter((product) => product.stock <= 5)
  .map((product) => ({
    id: product.id,
    name: product.name,
    currentStock: product.stock,
    suggestedQuantity: Math.max(20 - product.stock, 0),
  }));

  useEffect(() => {
  if (loggedInUser?.role !== "Admin") {
    return;
  }

  const lowStockCount = inventory.filter(
    (product) => product.stock <= 5
  ).length;

  if (lowStockCount > 0) {
    alert(
      `Stock Alert: ${lowStockCount} product(s) are running low or out of stock.`
    );
  }
}, [loggedInUser]);

useEffect(() => {
  if (loggedInUser?.role !== "Admin") {
    return;
  }

  const expiredCount = inventory.filter(
    (product) =>
      getExpiryStatus(product.expiryDate) === "Expired"
  ).length;

  const expiringSoonCount = inventory.filter(
    (product) =>
      getExpiryStatus(product.expiryDate).startsWith("Expires in")
  ).length;

  if (expiredCount > 0 || expiringSoonCount > 0) {
    alert(
      `Expiry Alert!\nExpired products: ${expiredCount}\nExpiring within 7 days: ${expiringSoonCount}`
    );
  }
}, [loggedInUser]);



  if (!loggedInUser) {
  return <Login onLogin={setLoggedInUser} />;
}

  return (
    <div className="app">
{["Admin", "Accounts"].includes(loggedInUser.role) && (
  <Dashboard
    loggedInUser={loggedInUser}
    salesHistory={salesHistory}
    expiredProductsCount={expiredProductsCount}
    expiringSoonCount={expiringSoonCount}
    todaysRevenue={todaysRevenue}
    todaysTransactionCount={todaysTransactionCount}
    todaysSales={todaysSales}
    bestSellingProducts={bestSellingProducts}
    inventory={inventory}
  />
)}


{["Admin", "Accounts"].includes(loggedInUser.role) && (
  <div className="sales-chart">
  <h2>Sales Performance</h2>
  <p className="chart-description">
    Track your store's revenue over the last 7 sales days.
  </p>

  <ResponsiveContainer width="100%" height={320}>
    <BarChart
      data={salesHistory.reduce((days, sale) => {
        const date = new Date(sale.date).toLocaleDateString();

        const existingDay = days.find(
          (day) => day.date === date
        );

        if (existingDay) {
          existingDay.revenue += sale.total;
        } else {
          days.push({
            date,
            revenue: sale.total,
          });
        }

        return days;
      }, []).slice(-7)}
    >
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="date" />
      <YAxis />
      <Tooltip
        formatter={(value) => [
          `GH₵ ${Number(value).toFixed(2)}`,
          "Revenue",
        ]}
      />
      <Bar
        dataKey="revenue"
        fill="#16a34a"
        radius={[6, 6, 0, 0]}
        maxBarSize={55}
      />
    </BarChart>
  </ResponsiveContainer>
</div>
)}



{["Admin", "Accounts"].includes(loggedInUser.role) && (
  <div className="sales-chart">
  <h2>Top-Selling Products</h2>
  <p className="chart-description">
    See which products are selling the most.
  </p>

  <ResponsiveContainer width="100%" height={320}>
    <BarChart data={bestSellingProducts}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="name" />
      <YAxis />
      <Tooltip
        formatter={(value) => [`${value} units`, "Quantity Sold"]}
      />
      <Bar
        dataKey="quantity"
        fill="#2563eb"
        radius={[6, 6, 0, 0]}
        maxBarSize={55}
      />
    </BarChart>
  </ResponsiveContainer>
</div>
)}



<header
  className={
    loggedInUser.role === "Accounts"
      ? "header accounts-header"
      : "header"
  }
>
  
<div className="cashier-header-info">

  <div className="logged-in-user">
    <span>
      Active User: <strong>{loggedInUser.username}</strong>
    </span>

    <span>
      Role: <strong>{loggedInUser.role}</strong>
    </span>
  </div>

  {["Admin", "Cashier"].includes(loggedInUser.role) && (
    <>
      <p><strong>Cashier ID:</strong> {loggedInUser.id}</p>
      <p><strong>Receipt No:</strong> {receiptNumber}</p>
      <p><strong>Date:</strong> {new Date().toLocaleDateString("en-GB")}</p>
    </>
  )}

  <button
    onClick={() => {
      setShowUserManagement(false);
      localStorage.removeItem("token");
      setLoggedInUser(null);
    }}
  >
    Logout
  </button>

</div>
<h1>EXCELLENT MALL</h1>

{loggedInUser.role === "Admin" ? (
  <h2 className="admin-page-title">Admin Dashboard</h2>
) : loggedInUser.role === "Accounts" ? (
  <h2 className="admin-page-title">Accounts Office</h2>
) : loggedInUser.role === "Pricing Office" ? (
  <h2 className="admin-page-title">Pricing Office</h2>
) : (
  <h2 className="cashier-page-title">Cashier Page</h2>
)}

{loggedInUser.role === "Admin" && (
  <button
    onClick={() => setShowUserManagement(!showUserManagement)}
  >
    {showUserManagement ? "Close User Management" : "User Management"}
  </button>
)}
</header>



  {loggedInUser.role === "Admin" && showUserManagement && (
  <UserManagement loggedInUser={loggedInUser} />
)}

      {loggedInUser.role !== "Accounts" && !showUserManagement && (
  <main className="cashier">
        <section className="products-section">
          
      <ProductSection
  loggedInUser={loggedInUser}
  showProductForm={showProductForm}
  setShowProductForm={setShowProductForm}
  newProduct={newProduct}
  setNewProduct={setNewProduct}
  saveNewProduct={saveNewProduct}
  barcodeInputRef={barcodeInputRef}
  barcode={barcode}
  setBarcode={setBarcode}
  addProduct={addProduct}
  search={search}
  setSearch={setSearch}
  categories={categories}
  selectedCategory={selectedCategory}
  setSelectedCategory={setSelectedCategory}
  filteredProducts={filteredProducts}
  getExpiryStatus={getExpiryStatus}
  addProductToSale={addProductToSale}
  updateProductPrice={updateProductPrice}
  deleteProduct={deleteProduct}
/>
        
        {["Admin", "Cashier"].includes(loggedInUser.role) && (
  <CashierCart
    saleItems={saleItems}
    decreaseQuantity={decreaseQuantity}
    increaseQuantity={increaseQuantity}
    removeItem={removeItem}
    finalTotal={finalTotal}
  />
)}
 
        </section>

{["Admin", "Cashier"].includes(loggedInUser.role) && (
<PaymentSection
  cashierName={cashierName}
  setCashierName={setCashierName}
  customerName={customerName}
  setCustomerName={setCustomerName}
  paymentMethod={paymentMethod}
  setPaymentMethod={setPaymentMethod}
  setAmountPaid={setAmountPaid}
  total={total}
  discount={discount}
  setDiscount={setDiscount}
  finalTotal={finalTotal}
  amountPaid={amountPaid}
  change={change}
  saleCompleted={saleCompleted}
  saleItems={saleItems}
  receiptNumber={receiptNumber}
  setReceiptNumber={setReceiptNumber}
  cashierId={loggedInUser.id}
  inventory={inventory}
  setSaleDate={setSaleDate}
  setSalesHistory={setSalesHistory}
  setInventory={setInventory}
  setSaleCompleted={setSaleCompleted}
  setShowReceipt={setShowReceipt}
/>
)}
        </main>
)}

      {["Admin", "Cashier"].includes(loggedInUser.role) && showReceipt && (
  <Receipt
    cashierName={cashierName}
    customerName={customerName}
    saleDate={saleDate}
    receiptNumber={receiptNumber}
    paymentMethod={paymentMethod}
    saleItems={saleItems}
    total={total}
    amountPaid={amountPaid}
    change={change}
    discountAmount={discountAmount}
    finalTotal={finalTotal}
    startNewSale={startNewSale}
  />
)}

      
{["Admin", "Pricing Office"].includes(loggedInUser.role) && (
  <div className="restock-alert">
    <h3>⚠️ Restock Alert</h3>

    {inventory.filter((product) => product.stock <= 5).length === 0 ? (
      <p>All products have sufficient stock.</p>
    ) : (
      <p>
        {inventory.filter((product) => product.stock <= 5).length} product(s)
        need restocking.
      </p>
    )}
  </div>
)}


     {["Admin", "Pricing Office"].includes(loggedInUser.role) && (
  <div className="restock-suggestions">
  <h3>Restock Suggestions</h3>

  {restockSuggestions.length === 0 ? (
    <p>No restocking needed right now.</p>
  ) : (
    restockSuggestions.map((product) => (
      <div key={product.id} className="suggestion-row">
        <span>{product.name}</span>
        <strong>Add {product.suggestedQuantity} units</strong>
        <p>Status: {product.status}</p>
        <button
  type="button"
  onClick={() => restockProduct(product.id)}
>
  Restock Now
</button>
      </div>
    ))
  )}
</div>
)}
       
       {["Admin", "Pricing Office"].includes(loggedInUser.role) && (
  <div className="low-stock-section">
  <h2>⚠️ Low Stock Products</h2>

  {inventory.filter((product) => product.stock <= 5).length === 0 ? (
    <p>All products have enough stock.</p>
  ) : (
    inventory
      .filter((product) => product.stock <= 5)
      .map((product) => (
        <div key={product.id} className="low-stock-item">
  <div>
  <strong>{product.name}</strong>
  <p>Current Stock: {product.stock}</p>

  <p
    className={
      product.stock === 0
        ? "out-of-stock"
        : product.stock <= 5
        ? "low-stock"
        : "in-stock"
    }
  >
    {product.stock === 0
      ? "Out of Stock"
      : product.stock <= 5
      ? "Low Stock"
      : "In Stock"}
  </p>
</div>

  <button
    type="button"
    className="restock-button"
    onClick={() => restockProduct(product.id)}
  >
    Restock
  </button>
</div>
      ))
  )}

  <button
  type="button"
  className="print-button"
  onClick={exportInventory}
>
  Export Inventory
</button>

{loggedInUser.role === "Admin" && (
<button
  type="button"
  className="backup-button"
  onClick={exportBackup}
>
  Download Full Backup
</button>
)}

{loggedInUser.role === "Admin" && (
<label className="restore-backup-label">
  Restore Backup
  <input
    type="file"
    accept=".json,application/json"
    onChange={restoreBackup}
  />
</label>
)}

  
  
  {loggedInUser.role === "Admin" && (
  <button
  className="reset-inventory-button"
  onClick={async () => {
    if (
      window.confirm(
        "Are you sure you want to reset the stock of ALL products to zero?"
      )
    ) {
      try {
        const response = await fetch(
          "http://localhost:5000/api/products/reset/all",
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${loggedInUser.token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to reset inventory.");
        }

        setInventory((prev) =>
          prev.map((product) => ({
            ...product,
            stock: 0,
          }))
        );

        alert("All product stock has been reset to zero.");
      } catch (error) {
        alert(error.message);
      }
    }
  }}
>
  Reset Inventory
</button>
)}
</div>
)}

{loggedInUser.role === "Admin" && (
  <div className="stock-history-section">
  <h2>Stock Movement History</h2>

  <p>
  Total Stock Movements: {stockHistory.length}
</p>

<p>
  Average Units per Restock: {averageRestockQuantity}
</p>

  <div className="restock-summary">
  <div>
    <span>Total Restock Transactions</span>
    <strong>{totalRestockTransactions}</strong>
  </div>

  <div>
    <span>Total Units Restocked</span>
    <strong>{totalUnitsRestocked}</strong>
  </div>
</div>

<div className="restock-product-summary">
  <h3>Total Units Restocked by Product</h3>

  {restockTotalsByProduct.length === 0 ? (
    <p>No restock records yet.</p>
  ) : (
    restockTotalsByProduct.map((item) => (
      <div key={item.productId} className="restock-product-row">
        <span>{item.productName}</span>
        <strong>{item.quantity} units</strong>
      </div>
    ))
  )}
</div>

  <button
  type="button"
  className="export-stock-button"
  onClick={exportStockHistory}
>
  Export Stock History
</button>

<button
  type="button"
  className="clear-stock-button"
  onClick={clearStockHistory}
>
  Clear Stock History
</button>

  <input
  type="text"
  className="stock-history-search"
  placeholder="Search by product name..."
  value={stockHistorySearch}
  onChange={(event) =>
    setStockHistorySearch(event.target.value)
  }
/>

<input
  type="date"
  className="stock-history-date"
  value={stockHistoryDate}
  onChange={(event) => setStockHistoryDate(event.target.value)}
/>

<button
  type="button"
  className="reset-stock-filters-button"
  onClick={resetStockHistoryFilters}
>
  Reset Stock Filters
</button>

  {stockHistory.length === 0 ? (
    <p>No stock movements recorded yet.</p>
  ) : (
    <div className="stock-history-list">
      {[...stockHistory]
  .filter((movement) => {
  const matchesName = movement.productName
    .toLowerCase()
    .includes(stockHistorySearch.toLowerCase());

  const movementDate = new Date(movement.date)
    .toLocaleDateString("en-CA");

  const matchesDate =
    !stockHistoryDate || movementDate === stockHistoryDate;

  return matchesName && matchesDate;
})
  .reverse()
  .map((movement) => (
        <div key={movement.id} className="stock-history-item">
          <div>
            <strong>{movement.productName}</strong>
            <p>{movement.date}</p>
          </div>

          <span>+{movement.quantityAdded} units</span>
        </div>
      ))}
    </div>
  )}
</div>
)}

      {["Admin", "Accounts"].includes(loggedInUser.role) && (
  <div className="sales-history">
        <input
  type="text"
  className="sales-history-search"
  placeholder="Search sales by receipt number..."
  value={salesSearch}
onChange={(e) => setSalesSearch(e.target.value)}
/>

<select
  value={salesPaymentFilter}
  onChange={(e) => setSalesPaymentFilter(e.target.value)}
>
  <option value="All">All Payment Methods</option>
  <option value="Cash">Cash</option>
  <option value="Card">Card</option>
  <option value="Mobile Money">Mobile Money</option>
</select>

<div className="sales-date-range">
  <div className="sales-date-filter">
    <label>Start Date</label>
    <input
      type="date"
      value={salesStartDate}
      onChange={(e) => setSalesStartDate(e.target.value)}
    />
  </div>

  <div className="sales-date-filter">
    <label>End Date</label>
    <input
      type="date"
      value={salesEndDate}
      onChange={(e) => setSalesEndDate(e.target.value)}
    />
  </div>
</div>

<button
  type="button"
  onClick={() => setSalesSearch("")}
  className="clear-search-button"
>
  Clear Search
</button>




<button
  type="button"
  className="reset-filters-button"
  onClick={() => {
    setSalesSearch("");
    setSalesStartDate("");
    setSalesEndDate("");
    setSalesPaymentFilter("All");
  }}
>
  Reset Filters
</button>
 

  <h2>📋 Sales History</h2>
  <p className="sales-count">
  Total Sales: {salesHistory.length}
</p>

<p className="sales-count">
  Latest Sale:{" "}
  {salesHistory.length > 0
    ? salesHistory[salesHistory.length - 1].date
    : "No sales yet"}
</p>

<p className="sales-count">
  Total Revenue: GH₵{" "}
  {salesHistory
    .reduce((sum, sale) => sum + sale.total, 0)
    .toFixed(2)}
</p>

{loggedInUser.role === "Admin" && (
  <button
    type="button"
    className="print-button"
    onClick={exportInventory}
  >
    Export Inventory
  </button>
)}

{loggedInUser.role === "Admin" && (
<button
  className="clear-history-button"
  onClick={() => {
    if (window.confirm("Are you sure you want to clear sales history?")) {
      setSalesHistory([]);
    }
  }}
>
  Clear Sales History
</button>
)}

  {salesHistory.length === 0 ? (
    <p>No sales yet.</p>
  ) : (
   salesHistory
  .filter((sale) => {
   const matchesCashier =
  loggedInUser.role === "Admin" ||
  loggedInUser.role === "Accounts" ||
  sale.cashier === loggedInUser.username;

    const matchesSearch =
      sale.receiptNumber
        .toString()
        .includes(salesSearch) ||
      (sale.customer || "")
        .toLowerCase()
        .includes(salesSearch.toLowerCase()) ||
      (sale.cashier || "")
        .toLowerCase()
        .includes(salesSearch.toLowerCase());

    const saleDateOnly = new Date(sale.date)
      .toLocaleDateString("en-CA");

    const matchesDate =
  (!salesStartDate || saleDateOnly >= salesStartDate) &&
  (!salesEndDate || saleDateOnly <= salesEndDate);

    const matchesPayment =
  salesPaymentFilter === "All" ||
  sale.paymentMethod === salesPaymentFilter;

return matchesCashier && matchesSearch && matchesDate && matchesPayment;
  })
  .map((sale) => (
      <div key={sale.receiptNumber} className="sale-history-item">
        <h3>Receipt #{sale.receiptNumber}</h3>
        <p>Date: {sale.date}</p>
        <p>
  Status: <strong>Completed</strong>
</p>
        <p>Cashier: {sale.cashier || "Not provided"}</p>
        <p>Customer: {sale.customer || "Walk-in Customer"}</p>
        <p>Payment: {sale.paymentMethod}</p>
        <p>
  Profit: GH₵{" "}
  {sale.items
    .reduce(
      (sum, item) =>
        sum +
        ((item.price - (item.costPrice || 0)) * item.quantity),
      0
    )
    .toFixed(2)}
</p>

        <div className="history-items">
  {sale.items.map((item) => (
    <p key={item.id}>
      {item.name} × {item.quantity}
    </p>
  ))}
</div>
        <strong>
          Total: GH₵ {sale.total.toFixed(2)}
        </strong>
      </div>
    ))
  )}
</div>
)}

<footer className="footer">

  <h3>SUPERMARKET</h3>
  <p>Fast • Simple • Reliable</p>
  <p>© 2026 Supermarket Cashier System</p>
  <p>Version 1.0</p>
</footer>

    </div>
  );
}

export default App;