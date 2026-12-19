import { NextResponse } from "next/server";
import { getDb, log, getSetting } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { normId } from "@/lib/excel";
import { saleStatements } from "@/lib/sale";

const bad = (error, status = 400) => NextResponse.json({ error }, { status });
const label = (r) => (r.sub_item_no ? `${r.item_no}/${r.sub_item_no}` : r.item_no);

// Complete a sale: one receipt, many items. Everything happens in one transaction.
export async function POST(req) {
  const s = await getSession(); if (!s) return bad("Please sign in", 401);
  const b = await req.json();
  const cat = b.category, nm = cat === "non_motor";
  const custId = nm ? normId(b.customer_id) : String(b.customer_id || "").trim(), typedName = String(b.customer_name || "").trim();
  const phone = String(b.customer_phone || "").trim();
  if (phone && !/^[0-9+\-\s()]{7,20}$/.test(phone)) return bad("Enter a valid telephone number");
  if (!["motor", "non_motor"].includes(cat)) return bad("Invalid stock type");
  if (nm && !custId) return bad("Enter the Employee / customer ID number");
  if (cat === "motor" && !typedName) return bad("Enter the customer name");
  const lines = Array.isArray(b.items) ? b.items : [];
  const ids = lines.map((i) => Number(i.id));
  if (!ids.length || new Set(ids).size !== ids.length) return bad("Add at least one item (each item once)");
  if (lines.some((i) => !Number.isFinite(Number(i.amount)) || Number(i.amount) < 0)) return bad("Every item needs a valid amount");

  const db = await getDb();
  const rows = (await db.execute({ sql: `SELECT * FROM stock_items WHERE category=? AND id IN (${ids.map(() => "?").join(",")})`, args: [cat, ...ids] })).rows;
  if (rows.length !== ids.length || rows.some((r) => r.status !== "available" || (nm && Number(r.quantity) < 1))) return bad("One or more items are no longer available", 409);

  // Another cashier is holding an item -> cannot sell it
  const now = Date.now();
  const held = rows.find((r) => !(nm && Number(r.quantity) > 1) && r.held_by && r.held_by !== s.username && Number(r.held_until) > now);
  if (held) return bad(`Item ${label(held)} is being handled by ${held.held_by}`, 409);

  let emp = null;
  if (nm) {
    // Employee details come from the uploaded employee list (never from the browser). IDs not in the list are allowed.
    emp = (await db.execute({ sql: "SELECT * FROM employees WHERE emp_id=?", args: [custId] })).rows[0] || null;
    // Duplicate ITEM_NO: the same ID cannot buy the same Item No twice under a tender (in this receipt or an earlier one)
    const dups = [], groups = {};
    for (const r of rows) { const k = `${r.item_no}|${r.tender_date || "none"}`; (groups[k] = groups[k] || []).push(r); }
    for (const g of Object.values(groups)) if (g.length > 1) dups.push(...g.map(label));
    for (const r of rows) {
      const { rows: hit } = await db.execute({
        sql: `SELECT 1 FROM sale_items si JOIN sales s ON s.id=si.sale_id
              WHERE s.category='non_motor' AND UPPER(s.customer_id)=?
                AND COALESCE(si.base_item_no, CASE WHEN instr(si.item_no,'/')>0 THEN substr(si.item_no,1,instr(si.item_no,'/')-1) ELSE si.item_no END)=?
                AND COALESCE(si.tender_date,'none')=? LIMIT 1`,
        args: [custId, String(r.item_no), r.tender_date || "none"] });
      if (hit.length) dups.push(label(r));
    }
    if (dups.length) {
      const items = [...new Set(dups)], canOverride = (await getSetting("allow_duplicate_override", "0")) === "1";
      if (!(b.override_duplicate && canOverride))
        return NextResponse.json({ error: "Duplicate item cannot be sale", duplicate: true, items, canOverride }, { status: 409 });
      await log(s.username, "duplicate_override", `${custId}: ${items.join(", ")}`);
    }
  }
  const custName = emp ? emp.name : typedName;
  const byId = Object.fromEntries(lines.map((l) => [Number(l.id), Number(l.amount)]));
  const total = rows.reduce((t, r) => t + byId[Number(r.id)], 0);
  const tenders = [...new Set(rows.map((r) => r.tender_date).filter(Boolean))].join(", ");
  const ymd = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }).replaceAll("-", "");

  // The same request sent twice (double click, retry after a slow network) returns the same receipt, never a second sale
  const token = `${s.uid}-${String(b.request_id || "").slice(0, 60) || globalThis.crypto.randomUUID()}`;
  const found = async () => { const x = (await db.execute({ sql: "SELECT id, receipt_no FROM sales WHERE sale_token=?", args: [token] })).rows[0]; return x ? { id: Number(x.id), receipt_no: x.receipt_no } : null; };
  const again = await found(); if (again) return NextResponse.json(again);

  const st = saleStatements({ token, cat, nm, rows, byId, tenders, ymd, emp, custId, custName, phone, total, user: s.username, userName: s.name, now, label });
  let err = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { await db.batch(st, "write"); err = null; break; }
    catch (e) { err = e; if (/busy|locked/i.test(String(e?.message)) && attempt < 3) { await new Promise((r) => setTimeout(r, 250 * attempt)); continue; } break; }
  }
  if (err) {
    const x = await found(); if (x) return NextResponse.json(x);
    const m = String(err.message);
    return bad(/CHECK constraint/i.test(m) ? "Sale failed: an item was sold just now. Refresh and try again" : /busy|locked/i.test(m) ? "The system is busy. Please press Complete sale again" : "Sale failed. Please try again", 409);
  }
  const done = await found();
  try { await log(s.username, "sale", `${done.receipt_no} ${cat} total ${total}`); } catch {}
  return NextResponse.json(done);
}
