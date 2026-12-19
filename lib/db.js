// SQLite access via libSQL: local file in dev, free Turso (hosted SQLite) on Vercel.
import { createClient } from "@libsql/client";
import bcrypt from "bcryptjs";
import fs from "fs";

const url = process.env.TURSO_DATABASE_URL || "file:data/salvage.db";
if (url.startsWith("file:")) fs.mkdirSync("data", { recursive: true });
const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });

// A stock line = Item No + Sub Item No (sub item may be empty)
const stockDdl = (name) => `CREATE TABLE ${name} (
     id INTEGER PRIMARY KEY AUTOINCREMENT, batch_id INTEGER NOT NULL, category TEXT NOT NULL,
     item_no TEXT NOT NULL, sub_item_no TEXT NOT NULL DEFAULT '', item_type TEXT, description TEXT, quantity REAL, est_value REAL,
     tender_date TEXT, status TEXT NOT NULL DEFAULT 'available', data TEXT NOT NULL, held_by TEXT, held_until INTEGER, tec_value REAL,
     UNIQUE (category, item_no, sub_item_no))`;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL,
     name TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','cashier')),
     password_hash TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS stock_batches (
     id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, filename TEXT,
     headings TEXT NOT NULL, row_count INTEGER, uploaded_by TEXT,
     uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
  // Core columns are mapped from whatever headings the Excel had; the full original row lives in `data` (JSON).
  stockDdl("IF NOT EXISTS stock_items"),
  `CREATE TABLE IF NOT EXISTS sales (
     id INTEGER PRIMARY KEY AUTOINCREMENT, receipt_no TEXT NOT NULL, category TEXT NOT NULL, tender_dates TEXT,
     customer_id TEXT, customer_name TEXT, cashier TEXT NOT NULL, cashier_name TEXT, total REAL NOT NULL,
     created_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS sale_items (
     id INTEGER PRIMARY KEY AUTOINCREMENT, sale_id INTEGER NOT NULL, item_id INTEGER NOT NULL, item_no TEXT,
     description TEXT, quantity REAL, amount REAL NOT NULL, tender_date TEXT)`,
  `CREATE TABLE IF NOT EXISTS employees (
     emp_id TEXT PRIMARY KEY, epf_no TEXT, emp_no TEXT, name TEXT, department TEXT, designation TEXT,
     joined TEXT, emp_type TEXT, uploaded_at TEXT DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS sale_guard (ok INTEGER NOT NULL CHECK (ok = 1))`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS activity_log (
     id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, action TEXT, detail TEXT,
     at TEXT DEFAULT CURRENT_TIMESTAMP)`,
];

let ready;
async function init() {
  await db.batch(SCHEMA, "write");
  // Item holds (cashier locks). Fails harmlessly if the columns already exist.
  for (const sql of ["ALTER TABLE stock_items ADD COLUMN held_by TEXT", "ALTER TABLE stock_items ADD COLUMN held_until INTEGER",
    "ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'",
    "ALTER TABLE sales ADD COLUMN customer_phone TEXT",
    "ALTER TABLE stock_items ADD COLUMN tec_value REAL", "ALTER TABLE sale_items ADD COLUMN base_value REAL", "ALTER TABLE sale_items ADD COLUMN base_item_no TEXT", "ALTER TABLE sale_items ADD COLUMN qty_deducted INTEGER NOT NULL DEFAULT 0", "ALTER TABLE sales ADD COLUMN sale_token TEXT",
    "ALTER TABLE sales ADD COLUMN emp_no TEXT", "ALTER TABLE sales ADD COLUMN emp_epf TEXT", "ALTER TABLE sales ADD COLUMN emp_dept TEXT",
    "ALTER TABLE sales ADD COLUMN emp_designation TEXT", "ALTER TABLE sales ADD COLUMN emp_type TEXT"]) {
    try { await db.execute(sql); } catch {}
  }
  await db.execute("CREATE INDEX IF NOT EXISTS idx_stock_cat_status ON stock_items (category, status)");
  await db.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_sales_token ON sales (sale_token)");
  // Older databases: rebuild stock_items once so Item No + Sub Item No is the unique key
  const cols = (await db.execute("PRAGMA table_info(stock_items)")).rows.map((r) => r.name);
  if (!cols.includes("sub_item_no")) {
    const c = "id,batch_id,category,item_no,item_type,description,quantity,est_value,tender_date,status,data,held_by,held_until";
    await db.batch([stockDdl("stock_items_new"),
      `INSERT INTO stock_items_new (${c.replace("item_no,", "item_no,sub_item_no,").replace("item_no,sub_item_no,", "item_no,sub_item_no,")}) SELECT ${c.replace("item_no,", "item_no,'',")} FROM stock_items`,
      "DROP TABLE stock_items", "ALTER TABLE stock_items_new RENAME TO stock_items"], "write");
  }
  const { rows } = await db.execute("SELECT COUNT(*) AS n FROM users");
  if (Number(rows[0].n) === 0) {
    const adminHash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || "ChangeMe@123", 10);
    const cashHash = bcrypt.hashSync(process.env.CASHIER_PASSWORD || "ChangeMe@123", 10);
    const users = [["Sagarad", "Administrator", "admin", adminHash]];
    for (let i = 1; i <= 5; i++) users.push([`Cashier${i}`, `Cashier ${i}`, "cashier", cashHash]);
    await db.batch(users.map((args) => ({
      sql: "INSERT INTO users (username, name, role, password_hash) VALUES (?,?,?,?)", args })), "write");
  }
}

export async function getDb() {
  if (!ready) ready = init().catch((e) => { ready = null; throw e; });
  await ready;
  return db;
}

export async function log(username, action, detail = "") {
  const d = await getDb();
  await d.execute({ sql: "INSERT INTO activity_log (username, action, detail) VALUES (?,?,?)", args: [username, action, detail] });
}

export async function getSetting(key, def = "") {
  const d = await getDb();
  const r = (await d.execute({ sql: "SELECT value FROM settings WHERE key=?", args: [key] })).rows[0];
  return r ? String(r.value) : def;
}
export async function setSetting(key, value) {
  const d = await getDb();
  await d.execute({ sql: "INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", args: [key, String(value)] });
}
