import { NextResponse } from "next/server";
import { setSetting, log } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function PUT(req) {
  const s = await getSession(); if (s?.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { allow_duplicate_override } = await req.json();
  await setSetting("allow_duplicate_override", allow_duplicate_override ? "1" : "0");
  await log(s.username, "setting", `allow_duplicate_override=${allow_duplicate_override ? 1 : 0}`);
  return NextResponse.json({ ok: true });
}
