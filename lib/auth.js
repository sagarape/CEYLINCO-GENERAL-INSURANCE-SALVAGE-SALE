// JWT stored in an httpOnly cookie. Role checks happen server-side in every route.
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";

const key = () => new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret-change-me");

export async function createSession(user) {
  const token = await new SignJWT({ uid: user.id, username: user.username, name: user.name, role: user.role })
    .setProtectedHeader({ alg: "HS256" }).setExpirationTime("8h").sign(key());
  cookies().set("session", token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 8 * 3600,
  });
}
export async function getSession() {
  const t = cookies().get("session")?.value;
  if (!t) return null;
  try {
    const p = (await jwtVerify(t, key())).payload;
    // Always re-check the account: disabled/rejected users lose access immediately, role changes apply live
    const { rows } = await (await getDb()).execute({ sql: "SELECT status, role FROM users WHERE id=?", args: [p.uid] });
    if (!rows[0] || rows[0].status !== "active") return null;
    return { ...p, role: rows[0].role };
  } catch { return null; }
}
export function destroySession() { cookies().delete("session"); }
