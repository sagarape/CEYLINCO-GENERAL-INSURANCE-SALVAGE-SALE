import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getDb, log } from "@/lib/db";
import { getSession } from "@/lib/auth";

const bad = (error, status = 400) => NextResponse.json({ error }, { status });
const STATUS = { approve: "active", enable: "active", reject: "rejected", disable: "disabled" };

// Admin only: approve / reject / disable / enable a user, or reset their password
export async function PATCH(req, { params }) {
  const s = await getSession(); if (s?.role !== "admin") return bad("Admin only", 403);
  const { action, password } = await req.json(), id = Number(params.id), db = await getDb();
  if (id === Number(s.uid)) return bad("You cannot change your own account here");
  const u = (await db.execute({ sql: "SELECT username FROM users WHERE id=?", args: [id] })).rows[0];
  if (!u) return bad("User not found", 404);
  if (STATUS[action]) await db.execute({ sql: "UPDATE users SET status=? WHERE id=?", args: [STATUS[action], id] });
  else if (action === "reset") {
    if (!password || String(password).length < 8) return bad("New password needs at least 8 characters");
    await db.execute({ sql: "UPDATE users SET password_hash=? WHERE id=?", args: [bcrypt.hashSync(String(password), 10), id] });
  } else return bad("Unknown action");
  await log(s.username, `user_${action}`, u.username);
  return NextResponse.json({ ok: true });
}
