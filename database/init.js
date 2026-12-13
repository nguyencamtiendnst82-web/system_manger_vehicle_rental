// database/init.js - Tạo database (nếu chưa có) và chạy database/schema.sql
import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) {
  throw new Error("Thiếu DATABASE_URL trong file .env");
}

const url = new URL(process.env.DATABASE_URL);
const dbName = decodeURIComponent(url.pathname.slice(1));
if (!dbName) {
  throw new Error("DATABASE_URL phải chỉ rõ tên database");
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaSql = await fs.readFile(path.join(__dirname, "schema.sql"), "utf8");

const conn = await mysql.createConnection({
  host: url.hostname,
  port: Number(url.port) || 3306,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  multipleStatements: true,
});

try {
  const safeDb = dbName.replace(/`/g, "``");
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${safeDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await conn.changeUser({ database: dbName });

  const [existingTables] = await conn.query("SHOW TABLES");
  if (existingTables.length > 0) {
    console.log(`Database ${dbName} đã có sẵn ${existingTables.length} bảng, bỏ qua khởi tạo schema.`);
  } else {
    await conn.query(schemaSql);
    console.log(`Đã khởi tạo schema cho database ${dbName}.`);
  }
} finally {
  await conn.end();
}
