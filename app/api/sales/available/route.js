import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Live list of available items, with who (else) is holding each one
export async function GET(req) {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const cat = new URL(req.url).searchParams.get("category"), now = Date.now();
  const db = await getDb();
  const { rows } = await db.execute({ sql: "SELECT id,item_no,sub_item_no,description,quantity,est_value,tender_date,held_by,held_until FROM stock_items WHERE category=? AND status='available' AND (category!='non_motor' OR quantity>=1) ORDER BY tender_date, id", args: [cat] });
  return NextResponse.json({ items: rows.map((r) => ({
    id: Number(r.id), item_no: r.sub_item_no ? `${r.item_no}/${r.sub_item_no}` : r.item_no, description: r.description, quantity: r.quantity, est_value: r.est_value, tender_date: r.tender_date,
    heldBy: r.held_by && r.held_by !== s.username && Number(r.held_until) > now ? r.held_by : null })) });
}
