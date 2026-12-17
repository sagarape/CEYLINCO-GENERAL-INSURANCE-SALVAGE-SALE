import * as XLSX from "xlsx";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { build } from "@/lib/reports";

export const runtime = "nodejs";

// Excel download of whichever report is on screen. Cashiers only get their own sales.
export async function GET(req) {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rep = await build(await getDb(), sp, s.role === "admin" ? null : s.username);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([rep.columns, ...rep.rows]), rep.title.slice(0, 30).replace(/[\\/?*[\]:]/g, " "));
  return new Response(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }), { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": `attachment; filename="${rep.type}-report-${rep.r.from}-to-${rep.r.to}.xlsx"` } });
}
