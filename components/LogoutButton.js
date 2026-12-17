"use client";
import { useRouter } from "next/navigation";
export default function LogoutButton() {
  const router = useRouter();
  return <button className="w-full rounded-lg bg-white/10 px-3 py-2 text-sm font-medium hover:bg-white/20" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/login"); }}>Sign out</button>;
}
