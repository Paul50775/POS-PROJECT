
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const pool = require("./db");

const productsRoutes = require("./routes/products");
const salesRoutes = require("./routes/sales");
const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/authMiddleware");

const PORT = process.env.PORT || 5000;

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// DATABASE CHECK
pool.query("SELECT NOW()")
  .then(() => {
    console.log("PostgreSQL database connected successfully!");
  })
  .catch((error) => {
    console.error("Database connection failed:", error.message);
  });

// ROUTES
app.use("/api/products", authMiddleware, productsRoutes);
app.use("/api/sales", authMiddleware, salesRoutes);
app.use("/api/auth", authRoutes);

// HOME ROUTE
app.get("/", (req, res) => {
  res.send("EXCELLENT MALL Backend is running!");
});

// HANDLE INVALID JSON
app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      message: "Invalid JSON request body.",
    });
  }

  console.error("Server error:", error.message);

  res.status(500).json({
    message: "Internal server error.",
  });
});

// START SERVER
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
