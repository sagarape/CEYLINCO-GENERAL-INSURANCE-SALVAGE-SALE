import * as XLSX from "xlsx";
import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { mapHeadings, cell, num } from "@/lib/excel";

export const runtime = "nodejs";

export async function POST(req) {
  const s = await getSession();
  if (s?.role !== "admin") return NextResponse.json({ error: "Only the admin can upload stock" }, { status: 403 });

  const form = await req.formData();
  const file = form.get("file"), category = form.get("category");
  if (!file || !["motor", "non_motor"].includes(category))
    return NextResponse.json({ error: "Choose a stock type and an Excel file" }, { status: 400 });

  let grid;
  try {
    const wb = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer", cellDates: true });
    grid = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null, raw: true });
  } catch { return NextResponse.json({ error: "That file could not be read as Excel" }, { status: 400 }); }

  const hi = grid.findIndex((r) => r.some((c) => c !== null));
  if (hi < 0) return NextResponse.json({ error: "The sheet is empty" }, { status: 400 });
  const headings = grid[hi].map((h) => (h == null ? "" : String(h).trim()));
  const map = mapHeadings(headings);
  if (map.item_no === undefined)
    return NextResponse.json({ error: `No Item No column found. Headings seen: ${headings.filter(Boolean).join(", ")}` }, { status: 400 });

  const db = await getDb();
  const existing = new Set((await db.execute({ sql: "SELECT item_no FROM stock_items WHERE category=?", args: [category] })).rows.map((r) => String(r.item_no)));
  const mapped = Object.fromEntries(Object.entries(map).map(([f, i]) => [f, headings[i]]));

  const items = []; let skipped = 0;
  for (const row of grid.slice(hi + 1)) {
    if (row.every((c) => c === null)) continue;
    const itemNo = String(cell(row[map.item_no]) ?? "");
    if (!itemNo || existing.has(itemNo)) { skipped++; continue; } // blank or already in stock
    existing.add(itemNo);
    const data = { __map: mapped };
    headings.forEach((h, i) => { if (h) data[h] = cell(row[i]); });
    const g = (f) => (map[f] === undefined ? null : cell(row[map[f]]));
    items.push([itemNo, g("item_type"), g("description"), num(g("quantity")), num(g("est_value")), g("tender_date"), JSON.stringify(data)]); // item type may be null
  }

  const b = await db.execute({
    sql: "INSERT INTO stock_batches (category, filename, headings, row_count, uploaded_by) VALUES (?,?,?,?,?)",
    args: [category, file.name, JSON.stringify(headings.filter(Boolean)), items.length, s.username],
  });
  const batchId = Number(b.lastInsertRowid);
  for (let i = 0; i < items.length; i += 200) {
    await db.batch(items.slice(i, i + 200).map((a) => ({
      sql: `INSERT INTO stock_items (batch_id, category, item_no, item_type, description, quantity, est_value, tender_date, data)
            VALUES (?,?,?,?,?,?,?,?,?)`, args: [batchId, category, ...a] })), "write");
  }
  await log(s.username, "stock_upload", `${category}: ${items.length} added, ${skipped} skipped (${file.name})`);
  return NextResponse.json({ inserted: items.length, skipped, headings: headings.filter(Boolean), mapped });
}
