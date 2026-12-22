
const express = require("express");
const router = express.Router();
const pool = require("../db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// REGISTER A USER (ADMIN ONLY)
router.post(
  "/register",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { username, password, role } = req.body;

      console.log("NEW REGISTER ROUTE RUNNING - 5 CHARACTER MINIMUM");

      // CLEAN AND VALIDATE USER DETAILS
      const cleanUsername =
        typeof username === "string" ? username.trim() : "";

      const cleanRole =
        typeof role === "string" ? role.trim() : "";

      if (!cleanUsername) {
        return res.status(400).json({
          message: "Username is required.",
        });
      }

      if (
        typeof password !== "string" ||
        password.length < 5
      ) {
        return res.status(400).json({
          message: "Password must be at least 5 characters.",
        });
      }

      if (
        !["Admin", "Cashier", "Accounts", "Pricing Office"].includes(cleanRole)
      ) {
        return res.status(400).json({
          message: "Please select a valid role.",
        });
      }

      // HASH PASSWORD
      const hashedPassword = await bcrypt.hash(password, 10);

      // SAVE USER
      const result = await pool.query(
        `INSERT INTO users (username, password, role)
         VALUES ($1, $2, $3)
         RETURNING id, username, role`,
        [cleanUsername, hashedPassword, cleanRole]
      );

      res.status(201).json({
        message: "User registered successfully.",
        user: result.rows[0],
      });

    } catch (error) {
      console.error("Register user error:", error.message);

      const status = error.code === "23505" ? 409 : 500;

      res.status(status).json({
        message:
          status === 409
            ? "Username already exists."
            : "Failed to register user.",
      });
    }
  }
);

// LOGIN A USER
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== "string" ||
      !username.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Username and password are required.",
      });
    }

    const result = await pool.query(
      "SELECT * FROM users WHERE username = $1",
      [username.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: "Invalid username or password.",
      });
    }

    const user = result.rows[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid username or password.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Login failed. Please try again.",
    });
  }
});

// GET ALL USERS (ADMIN ONLY)
router.get(
  "/users",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const result = await pool.query(
        "SELECT id, username, role FROM users ORDER BY id ASC"
      );

      res.json(result.rows);

    } catch (error) {
      console.error("Fetch users error:", error.message);

      res.status(500).json({
        message: "Failed to fetch users.",
      });
    }
  }
);

// CHANGE A USER'S PASSWORD (ADMIN ONLY)
router.patch(
  "/users/:id/password",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const userId = Number(req.params.id);
      const { password } = req.body;

      if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
          message: "Invalid user ID.",
        });
      }

      if (typeof password !== "string" || password.length < 5) {
        return res.status(400).json({
          message: "Password must be at least 5 characters.",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const result = await pool.query(
        "UPDATE users SET password = $1 WHERE id = $2 RETURNING id, username, role",
        [hashedPassword, userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: "User not found.",
        });
      }

      res.json({
        message: "Password changed successfully.",
        user: result.rows[0],
      });
    } catch (error) {
      console.error("Change password error:", error.message);

      res.status(500).json({
        message: "Failed to change password.",
      });
    }
  }
);

// DELETE A USER (ADMIN ONLY)
router.delete(
  "/users/:id",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const userId = Number(req.params.id);

      if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
          message: "Invalid user ID.",
        });
      }

      if (userId === Number(req.user.id)) {
        return res.status(400).json({
          message: "You cannot delete your own account.",
        });
      }

      const result = await pool.query(
        "DELETE FROM users WHERE id = $1 RETURNING id, username, role",
        [userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: "User not found.",
        });
      }

      res.json({
        message: "User deleted successfully.",
        user: result.rows[0],
      });

    } catch (error) {
      console.error("Delete user error:", error);

      res.status(500).json({
        message: error.message,
      });
    }
  }
);

module.exports = router;
