import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { getSession } from "@/lib/auth";

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

// Admin only, and the admin must type their own password. Items on the receipt go back to available stock.
export async function DELETE(req, { params }) {
  const s = await getSession(); if (s?.role !== "admin") return bad("Only the admin can delete receipts", 403);
  const { password } = await req.json(), db = await getDb(), id = Number(params.id);
  const me = (await db.execute({ sql: "SELECT password_hash FROM users WHERE id=?", args: [s.uid] })).rows[0];
  if (!me || !bcrypt.compareSync(String(password || ""), me.password_hash)) return bad("Wrong admin password", 403);
  const sale = (await db.execute({ sql: "SELECT receipt_no FROM sales WHERE id=?", args: [id] })).rows[0];
  if (!sale) return bad("Receipt not found", 404);
  const items = (await db.execute({ sql: "SELECT item_id, qty_deducted FROM sale_items WHERE sale_id=?", args: [id] })).rows;
  try {
    await db.batch([
      ...items.map((it) => Number(it.qty_deducted) > 0
        ? { sql: "UPDATE stock_items SET quantity=quantity+?, status='available', held_by=NULL, held_until=NULL WHERE id=?", args: [Number(it.qty_deducted), it.item_id] }
        : { sql: "UPDATE stock_items SET status='available', held_by=NULL, held_until=NULL WHERE id=?", args: [it.item_id] }),
      { sql: "DELETE FROM sale_items WHERE sale_id=?", args: [id] }, { sql: "DELETE FROM sales WHERE id=?", args: [id] }], "write");
  } catch { return bad("Could not delete the receipt", 500); }
  await log(s.username, "receipt_delete", `${sale.receipt_no} (${items.length} items returned to stock)`);
  return NextResponse.json({ ok: true });
}
