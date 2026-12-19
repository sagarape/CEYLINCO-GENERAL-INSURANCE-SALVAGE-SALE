import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

const HOLD_MS = 5 * 60 * 1000; // a hold lapses 5 minutes after the cashier's page stops refreshing it

// hold = lock items for this cashier (or extend own lock); release = unlock. Returns ids that could not be held.
export async function POST(req) {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const { ids = [], action } = await req.json(), db = await getDb(), now = Date.now(), failed = [];
  for (const id of ids.map(Number)) {
    if (action === "release") {
      await db.execute({ sql: "UPDATE stock_items SET held_by=NULL, held_until=NULL WHERE id=? AND held_by=?", args: [id, s.username] });
      continue;
    }
    const it = (await db.execute({ sql: "SELECT category, quantity FROM stock_items WHERE id=?", args: [id] })).rows[0];
    if (!it) { failed.push(id); continue; }
    if (it.category === "non_motor" && Number(it.quantity) > 1) continue; // several units left: no lock needed
    // atomic: only succeeds if free, expired, or already ours
    const r = await db.execute({
      sql: `UPDATE stock_items SET held_by=?, held_until=? WHERE id=? AND status='available'
            AND (held_by IS NULL OR held_by=? OR held_until<?)`, args: [s.username, now + HOLD_MS, id, s.username, now] });
    if (r.rowsAffected !== 1) failed.push(id);
  }
  return NextResponse.json({ failed });
}
