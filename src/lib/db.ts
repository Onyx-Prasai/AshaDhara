/**
 * src/lib/db.ts
 * Singleton mysql2 connection pool for AashaDhara.
 * Uses environment variables from .env.local.
 */

import mysql from "mysql2/promise";

function createPool() {
  return mysql.createPool({
    host: process.env.DB_HOST ?? "127.0.0.1",
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "aashadhara",
    port: 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    // Always return JS Date objects for datetime columns
    dateStrings: false,
    timezone: "+00:00",
  });
}

// In development, avoid creating a new pool on every hot-reload.
// In production, `global` is clean so a fresh pool is made once.
declare global {
  // eslint-disable-next-line no-var
  var __mysqlPool: mysql.Pool | undefined;
}

const pool: mysql.Pool = global.__mysqlPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  global.__mysqlPool = pool;
}

export default pool;

/**
 * Convenience wrapper — runs a query and returns typed rows.
 *
 * @example
 * const rows = await query<{ id: number }>("SELECT id FROM users LIMIT 1");
 */
export async function query<T = mysql.RowDataPacket>(
  sql: string,
  values?: (string | number | boolean | null | Date | Buffer)[]
): Promise<T[]> {
  const [rows] = await pool.execute<mysql.RowDataPacket[]>(sql, values);
  return rows as T[];
}
