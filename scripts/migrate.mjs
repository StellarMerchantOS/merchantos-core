import pg from "pg";
import { readFile } from "node:fs/promises";

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL ??
    "postgresql://merchantos:merchantos_dev_only@localhost:5432/merchantos"
});

try {
  const sql = await readFile("migrations/001_initial.sql", "utf8");
  await pool.query(sql);
  await pool.query(
    "INSERT INTO schema_migrations(version) VALUES($1) ON CONFLICT DO NOTHING",
    ["001_initial"]
  );
  console.log("Database migration completed.");
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
