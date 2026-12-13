// db.js - Kết nối MySQL 8 bằng mysql2/promise
// Đọc DATABASE_URL trong file .env, ví dụ:
//   DATABASE_URL="mysql://user:password@localhost:3306/ten_csdl"
import "dotenv/config";
import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) {
  throw new Error("Thiếu DATABASE_URL trong file .env");
}

function buildPoolConfig(databaseUrl) {
  const url = new URL(databaseUrl);
  return {
    host: url.hostname,
    port: Number(url.port) || 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    waitForConnections: true,
    connectionLimit: 10,
    decimalNumbers: true,
    supportBigNumbers: true,
    bigNumberStrings: false,
  };
}

export const pool = mysql.createPool(buildPoolConfig(process.env.DATABASE_URL));

// Chuyển tagged template thành { text, values } với placeholder ?
export function buildSql(strings, ...values) {
  let text = "";
  for (let i = 0; i < strings.length; i++) {
    text += strings[i];
    if (i < values.length) text += "?";
  }
  return { text, values };
}

export async function query(sqlText, params = [], conn = pool) {
  const [rows] = await conn.query(sqlText, params);
  return rows;
}

export async function execute(sqlText, params = [], conn = pool) {
  const [result] = await conn.query(sqlText, params);
  return result;
}

// Tagged template: await sql`SELECT * FROM xe WHERE maXe = ${maXe}`
export async function sql(strings, ...values) {
  const { text, values: params } = buildSql(strings, ...values);
  return query(text, params);
}

// Chạy toàn bộ callback trên CÙNG MỘT connection trong transaction
export async function transaction(callback) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const tx = {
      conn,
      query: (sqlText, params = []) => query(sqlText, params, conn),
      execute: (sqlText, params = []) => execute(sqlText, params, conn),
    };
    const result = await callback(tx);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function closePool() {
  await pool.end();
}
