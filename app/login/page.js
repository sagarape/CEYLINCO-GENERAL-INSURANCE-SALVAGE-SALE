"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = new FormData(e.target);
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: f.get("username"), password: f.get("password") }) });
    if (r.ok) router.push("/dashboard"); else { setErr((await r.json()).error); setBusy(false); }
  }
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-navy via-steel to-[#1f78b4] p-12 text-white md:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-ochre/30 blur-3xl" />
        <div className="absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-sky-300/20 blur-3xl" />
        <div className="relative text-lg font-bold tracking-tight">Ceylinco General Insurance</div>
        <div className="relative">
          <h1 className="max-w-md text-4xl font-bold leading-tight">Every salvage item, from tender to receipt.</h1>
          <p className="mt-4 max-w-md text-sky-100">Upload stock, run tender sales and print customer receipts for motor and non-motor salvage in one place.</p>
        </div>
        <div className="relative text-sm text-sky-100">Salvage Sale Portal</div>
      </section>
      <section className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-bold">Sign in</h2>
          <label className="block text-sm font-medium">Username<input name="username" required autoComplete="username" className="input mt-1" /></label>
          <label className="block text-sm font-medium">Password<input name="password" type="password" required autoComplete="current-password" className="input mt-1" /></label>
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>}
          <button disabled={busy} className="btn btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
          <p className="text-center text-sm text-slate-600">New cashier? <Link href="/signup" className="font-semibold text-steel underline">Create an account</Link></p>
        </form>
      </section>
    </main>
  );
}
