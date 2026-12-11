import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

// Creates a cashier account in "pending" state. It cannot sign in until an admin approves it.
export async function POST(req) {
  const b = await req.json();
  const u = String(b.username || "").trim(), n = String(b.name || "").trim(), p = String(b.password || "");
  if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) return bad("Username must be 3 to 20 letters, numbers or underscores");
  if (n.length < 2) return bad("Enter your full name");
  if (p.length < 8) return bad("Password needs at least 8 characters");
  const db = await getDb();
  const dup = await db.execute({ sql: "SELECT 1 FROM users WHERE lower(username)=lower(?)", args: [u] });
  if (dup.rows.length) return bad("That username is already taken", 409);
  await db.execute({ sql: "INSERT INTO users (username, name, role, password_hash, status) VALUES (?,?,'cashier',?,'pending')", args: [u, n, bcrypt.hashSync(p, 10)] });
  await log(u, "signup");
  return NextResponse.json({ ok: true });
}
