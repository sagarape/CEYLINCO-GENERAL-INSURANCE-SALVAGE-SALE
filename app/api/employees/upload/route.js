import * as XLSX from "xlsx";
import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { mapHeadings, cell, normId, normDate, EMP_ALIASES } from "@/lib/excel";

export const runtime = "nodejs";
const bad = (error) => NextResponse.json({ error }, { status: 400 });
const txt = (v) => (v === null || v === undefined ? null : String(v).trim() || null);

// Adds only EMP_IDs that are not already in the employee list (existing employees are never changed).
export async function POST(req) {
  const s = await getSession();
  if (s?.role !== "admin") return NextResponse.json({ error: "Only the admin can upload the employee list" }, { status: 403 });
  const file = (await req.formData()).get("file");
  if (!file) return bad("Choose an Excel file");
  let wb;
  try { wb = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer", cellDates: true }); } catch { return bad("That file could not be read as Excel"); }

  let pick = null, best = 0;
  for (const name of wb.SheetNames) {
    const g = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: null, raw: true });
    for (let i = 0; i < Math.min(g.length, 30); i++) {
      const h = g[i].map((x) => (x == null ? "" : String(x).trim())), m = mapHeadings(h, EMP_ALIASES);
      const score = Object.keys(m).length;
      if (m.emp_id !== undefined && score > best) { best = score; pick = { name, g, hi: i, map: m }; }
    }
  }
  if (!pick) return bad(`No heading row with EMP_ID was found. Sheets checked: ${wb.SheetNames.join(", ")}`);
  const { g, hi, map } = pick, v = (row, f) => (map[f] === undefined ? null : cell(row[map[f]]));

  const db = await getDb();
  const have = new Set((await db.execute("SELECT emp_id FROM employees")).rows.map((r) => r.emp_id));
  const seen = new Set(), fresh = [];
  let noId = 0, dupInFile = 0, already = 0, total = 0;
  for (const row of g.slice(hi + 1)) {
    if (row.every((c) => cell(c) === null)) continue;
    total++;
    const id = normId(v(row, "emp_id"));
    if (!id) { noId++; continue; }
    if (seen.has(id)) { dupInFile++; continue; }
    seen.add(id);
    if (have.has(id)) { already++; continue; }
    fresh.push([id, txt(v(row, "epf_no")), txt(v(row, "emp_no")), txt(v(row, "name")), txt(v(row, "department")), txt(v(row, "designation")), txt(normDate(v(row, "joined"))), txt(v(row, "emp_type"))]);
  }
  let added = 0;
  for (let i = 0; i < fresh.length; i += 200) {
    const res = await db.batch(fresh.slice(i, i + 200).map((a) => ({
      sql: "INSERT OR IGNORE INTO employees (emp_id, epf_no, emp_no, name, department, designation, joined, emp_type) VALUES (?,?,?,?,?,?,?,?)", args: a })), "write");
    added += res.reduce((t, r) => t + r.rowsAffected, 0);
  }
  await log(s.username, "employee_upload", `${added} added, ${already} already listed, ${noId} without EMP_ID (${file.name})`);
  return NextResponse.json({ total, added, already, noId, dupInFile, sheet: pick.name });
}
