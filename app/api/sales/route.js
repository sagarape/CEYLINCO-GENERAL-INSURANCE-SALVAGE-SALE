import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { getSession } from "@/lib/auth";

const bad = (error, status = 400) => NextResponse.json({ error }, { status });
const label = (r) => (r.sub_item_no ? `${r.item_no}/${r.sub_item_no}` : r.item_no);

// Complete a sale: one receipt, many items. Everything happens in one transaction.
export async function POST(req) {
  const s = await getSession(); if (!s) return bad("Please sign in", 401);
  const b = await req.json();
  const cat = b.category, custId = String(b.customer_id || "").trim(), custName = String(b.customer_name || "").trim();
  const phone = String(b.customer_phone || "").trim();
  if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) return bad("Enter a valid telephone number");
  if (!["motor", "non_motor"].includes(cat)) return bad("Invalid stock type");
  if (cat === "non_motor" && !custId) return bad("Enter the Employee / customer ID number");
  if (cat === "motor" && !custName) return bad("Enter the customer name");
  const lines = Array.isArray(b.items) ? b.items : [];
  const ids = lines.map((i) => Number(i.id));
  if (!ids.length || new Set(ids).size !== ids.length) return bad("Add at least one item (each item once)");
  if (lines.some((i) => !Number.isFinite(Number(i.amount)) || Number(i.amount) < 0)) return bad("Every item needs a valid amount");

  const db = await getDb();
  const rows = (await db.execute({ sql: `SELECT * FROM stock_items WHERE category=? AND id IN (${ids.map(() => "?").join(",")})`, args: [cat, ...ids] })).rows;
  if (rows.length !== ids.length || rows.some((r) => r.status !== "available")) return bad("One or more items are no longer available", 409);

  // Another cashier is holding an item -> cannot sell it
  const now = Date.now();
  const held = rows.find((r) => r.held_by && r.held_by !== s.username && Number(r.held_until) > now);
  if (held) return bad(`Item ${label(held)} is being handled by ${held.held_by}`, 409);

  if (cat === "non_motor") {
    // Rule: the same ID number cannot buy the same Item No twice (different Item Nos are fine)
    for (const r of rows) {
      const { rows: hit } = await db.execute({
        sql: `SELECT 1 FROM sale_items si JOIN sales s ON s.id=si.sale_id
              WHERE s.category='non_motor' AND s.customer_id=? AND si.item_no=? AND COALESCE(si.tender_date,'none')=? LIMIT 1`,
        args: [custId, label(r), r.tender_date || "none"] });
      if (hit.length) return bad(`ID ${custId} already bought item ${label(r)} under this tender`);
    }
  }
  const byId = Object.fromEntries(lines.map((l) => [Number(l.id), Number(l.amount)]));
  const total = rows.reduce((t, r) => t + byId[Number(r.id)], 0);
  const tenders = [...new Set(rows.map((r) => r.tender_date).filter(Boolean))].join(", ");
  const ymd = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }).replaceAll("-", "");

  const tx = await db.transaction("write");
  try {
    const r = await tx.execute({
      sql: `INSERT INTO sales (receipt_no, category, tender_dates, customer_id, customer_name, customer_phone, cashier, cashier_name, total) VALUES ('TMP',?,?,?,?,?,?,?,?)`,
      args: [cat, tenders, custId || null, custName || null, phone || null, s.username, s.name, total] });
    const id = Number(r.lastInsertRowid), receipt = `RC-${ymd}-${String(id).padStart(5, "0")}`;
    await tx.execute({ sql: "UPDATE sales SET receipt_no=? WHERE id=?", args: [receipt, id] });
    for (const it of rows) {
      const u = await tx.execute({ sql: "UPDATE stock_items SET status='sold', held_by=NULL, held_until=NULL WHERE id=? AND status='available' AND (held_by IS NULL OR held_by=? OR held_until<?)", args: [it.id, s.username, now] });
      if (u.rowsAffected !== 1) throw new Error("gone");
      await tx.execute({ sql: "INSERT INTO sale_items (sale_id, item_id, item_no, description, quantity, amount, tender_date) VALUES (?,?,?,?,?,?,?)",
        args: [id, it.id, label(it), it.description, it.quantity, byId[Number(it.id)], it.tender_date] });
    }
    await tx.commit();
    await log(s.username, "sale", `${receipt} ${cat} total ${total}`);
    return NextResponse.json({ id, receipt_no: receipt });
  } catch { await tx.rollback(); return bad("Sale failed: an item was sold just now. Refresh and try again", 409); }
  finally { tx.close(); }
}
