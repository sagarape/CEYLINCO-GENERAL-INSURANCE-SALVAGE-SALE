import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

// First gate: no valid session cookie -> login. Routes still check roles themselves.
export async function middleware(req) {
  try {
    await jwtVerify(req.cookies.get("session")?.value, new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret-change-me"));
    return NextResponse.next();
  } catch {
    if (req.nextUrl.pathname.startsWith("/api")) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    return NextResponse.redirect(new URL("/login", req.url));
  }
}
export const config = { matcher: ["/dashboard/:path*", "/api/stock/:path*", "/api/sales/:path*", "/api/users/:path*", "/api/reports/:path*", "/api/receipts/:path*", "/api/employees/:path*", "/api/settings/:path*"] };
