import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { normId } from "@/lib/excel";

export const dynamic = "force-dynamic";

// Exact EMP_ID match only, so the sale form can fill in name / department / designation
export async function GET(req) {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const id = normId(new URL(req.url).searchParams.get("id"));
  if (id.length < 3) return NextResponse.json({ found: false });
  const e = (await (await getDb()).execute({ sql: "SELECT * FROM employees WHERE emp_id=?", args: [id] })).rows[0];
  return NextResponse.json(e ? { found: true, employee: { ...e } } : { found: false });
}
