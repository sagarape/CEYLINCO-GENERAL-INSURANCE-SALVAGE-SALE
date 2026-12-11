import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { num } from "@/lib/excel";

async function admin() { const s = await getSession(); return s?.role === "admin" ? s : null; }

// Edit core fields (admin only). The original-heading copy in `data` is kept in sync so tables stay consistent.
export async function PUT(req, { params }) {
  const s = await admin(); if (!s) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const b = await req.json(), db = await getDb();
  const cur = (await db.execute({ sql: "SELECT * FROM stock_items WHERE id=?", args: [params.id] })).rows[0];
  if (!cur) return NextResponse.json({ error: "Item not found" }, { status: 404 });
  const v = {
    item_type: b.item_type || null, description: b.description || null,
    quantity: num(b.quantity), est_value: num(b.est_value), tender_date: b.tender_date || null,
  };
  const data = JSON.parse(cur.data);
  for (const [f, val] of Object.entries(v)) if (data.__map?.[f]) data[data.__map[f]] = val;
  await db.execute({
    sql: `UPDATE stock_items SET item_type=?, description=?, quantity=?, est_value=?, tender_date=?, data=? WHERE id=?`,
    args: [v.item_type, v.description, v.quantity, v.est_value, v.tender_date, JSON.stringify(data), params.id],
  });
  await log(s.username, "stock_edit", `item ${cur.item_no} (${cur.category})`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req, { params }) {
  const s = await admin(); if (!s) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const db = await getDb();
  const cur = (await db.execute({ sql: "SELECT item_no, category FROM stock_items WHERE id=?", args: [params.id] })).rows[0];
  await db.execute({ sql: "DELETE FROM stock_items WHERE id=?", args: [params.id] });
  if (cur) await log(s.username, "stock_delete", `item ${cur.item_no} (${cur.category})`);
  return NextResponse.json({ ok: true });
}
