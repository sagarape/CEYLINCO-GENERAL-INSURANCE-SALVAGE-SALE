import * as XLSX from "xlsx";
import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { mapHeadings, cell, num, normDate } from "@/lib/excel";

export const runtime = "nodejs";
const bad = (error) => NextResponse.json({ error }, { status: 400 });

export async function POST(req) {
  const s = await getSession();
  if (s?.role !== "admin") return NextResponse.json({ error: "Only the admin can upload stock" }, { status: 403 });
  const form = await req.formData(), file = form.get("file"), category = form.get("category");
  if (!file || !["motor", "non_motor"].includes(category)) return bad("Choose a stock type and an Excel file");

  let wb;
  try { wb = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer", cellDates: true }); } catch { return bad("That file could not be read as Excel"); }

  // Find the heading row: check every sheet, and the first 30 rows of each (title rows are skipped)
  // Score every row of every sheet by how many known headings it holds; the best one is the heading row
  // (so a sheet that merely lists the column names one per row loses to the real data sheet).
  let pick = null, best = 0;
  for (const name of wb.SheetNames) {
    const g = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: null, raw: true });
    for (let i = 0; i < Math.min(g.length, 30); i++) {
      const h = g[i].map((x) => (x == null ? "" : String(x).trim())), m = mapHeadings(h);
      const hasKey = m.item_no !== undefined || m.lot_no !== undefined || m.vehicle_no !== undefined;
      const score = Object.keys(m).length + h.filter(Boolean).length / 100;
      if (hasKey && score > best) { best = score; pick = { name, g, hi: i, headings: h, map: m }; }
    }
  }
  if (!pick) return bad(`No heading row with ITEM_NO (or LOT_NO / VEHICLE_NO) was found. Sheets checked: ${wb.SheetNames.join(", ")}`);
  const { g, hi, headings, map } = pick;

  const db = await getDb();
  const existing = new Set((await db.execute({ sql: "SELECT item_no, sub_item_no FROM stock_items WHERE category=?", args: [category] })).rows.map((r) => `${r.item_no}|${r.sub_item_no}`));
  const mapped = Object.fromEntries(Object.entries(map).map(([f, i]) => [f, headings[i]]));
  const val = (row, f) => (map[f] === undefined ? null : cell(row[map[f]]));
  const first = (row, ...fs) => { for (const f of fs) { const v = val(row, f); if (v !== null) return String(v); } return ""; };

  const items = []; let skipped = 0;
  for (const row of g.slice(hi + 1)) {
    if (row.every((c) => cell(c) === null)) continue;
    const itemNo = first(row, "item_no", "lot_no", "vehicle_no"), subNo = category === "non_motor" ? "" : first(row, "sub_item_no"); // non-motor has no sub items: it has QTY instead
    const key = `${itemNo}|${subNo}`;
    if (!itemNo || existing.has(key)) { skipped++; continue; } // no key at all, or already in stock
    existing.add(key);
    const tender = normDate(val(row, "tender_date"));
    const data = { __map: mapped };
    headings.forEach((h, i) => { if (h) data[h] = cell(row[i]); });
    if (map.tender_date !== undefined) data[headings[map.tender_date]] = tender;
    const vehicle = val(row, "vehicle_no");
    const desc = val(row, "description") ?? (vehicle ? `Vehicle ${vehicle}` : null);
    items.push([itemNo, subNo, val(row, "item_type"), desc, Math.max(0, num(val(row, "quantity")) ?? 1), num(val(row, "est_value")) ?? num(val(row, "tec_value")), tender, num(val(row, "tec_value")), JSON.stringify(data), category === "non_motor" && (num(val(row, "quantity")) ?? 1) <= 0 ? "sold" : "available"]);
  }

  const b = await db.execute({ sql: "INSERT INTO stock_batches (category, filename, headings, row_count, uploaded_by) VALUES (?,?,?,?,?)",
    args: [category, file.name, JSON.stringify(headings.filter(Boolean)), items.length, s.username] });
  const batchId = Number(b.lastInsertRowid);
  for (let i = 0; i < items.length; i += 200) {
    await db.batch(items.slice(i, i + 200).map((a) => ({
      sql: `INSERT INTO stock_items (batch_id, category, item_no, sub_item_no, item_type, description, quantity, est_value, tender_date, tec_value, data, status)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`, args: [batchId, category, ...a] })), "write");
  }
  await log(s.username, "stock_upload", `${category}: ${items.length} added, ${skipped} skipped (${file.name}, sheet ${pick.name})`);
  return NextResponse.json({ inserted: items.length, skipped, sheet: pick.name, headings: headings.filter(Boolean), mapped });
}
