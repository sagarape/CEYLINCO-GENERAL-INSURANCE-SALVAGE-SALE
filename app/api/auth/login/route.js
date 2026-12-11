import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { createSession } from "@/lib/auth";

export async function POST(req) {
  const { username, password } = await req.json();
  const db = await getDb();
  const { rows } = await db.execute({ sql: "SELECT * FROM users WHERE lower(username)=lower(?)", args: [String(username || "").trim()] });
  const u = rows[0];
  if (!u || !bcrypt.compareSync(String(password || ""), u.password_hash)) {
    await log(String(username || "?"), "login_failed");
    return NextResponse.json({ error: "Wrong username or password" }, { status: 401 });
  }
  if (u.status !== "active") {
    const msg = u.status === "pending" ? "Your account is waiting for admin approval" : "This account is not active. Please contact the admin";
    return NextResponse.json({ error: msg }, { status: 403 });
  }
  await createSession({ id: u.id, username: u.username, name: u.name, role: u.role });
  await log(u.username, "login");
  return NextResponse.json({ ok: true });
}
