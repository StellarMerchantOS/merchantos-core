import pg from "pg";
import { readFile, readdir } from "node:fs/promises";

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL ??
    "postgresql://merchantos:merchantos_dev_only@localhost:5432/merchantos"
});

try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const files = (await readdir("migrations"))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const version = file.replace(/\.sql$/, "");
    const existing = await pool.query(
      "SELECT 1 FROM schema_migrations WHERE version = $1",
      [version]
    );

    if (existing.rowCount) {
      console.log(`Skipping ${version}; already applied.`);
      continue;
    }

    const sql = await readFile(`migrations/${file}`, "utf8");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations(version) VALUES($1)",
        [version]
      );
      await client.query("COMMIT");
      console.log(`Applied ${version}.`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  console.log("Database migrations completed.");
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
