
const { Pool } = require("pg");
require("dotenv").config();

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
    })
  : new Pool({
      user: process.env.DB_USER,
      host: process.env.DB_HOST,
      database: process.env.DB_NAME,
      password: process.env.DB_PASSWORD,
      port: Number(process.env.DB_PORT) || 5432,
    });

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error.message);
});

pool.query(`
  SELECT
    current_database() AS database_name,
    current_schema() AS schema_name,
    current_user AS database_user,
    to_regclass('public.users') AS users_table
`)
.then((result) => {
  console.log("DATABASE CHECK:", result.rows[0]);
})
.catch((error) => {
  console.error("DATABASE CHECK FAILED:", error.message);
});

module.exports = pool;
