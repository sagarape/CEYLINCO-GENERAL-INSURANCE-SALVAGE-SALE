"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = new FormData(e.target);
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: f.get("username"), password: f.get("password") }) });
    if (r.ok) router.push("/dashboard"); else { setErr((await r.json()).error); setBusy(false); }
  }
  return (
    <main className="relative grid min-h-screen overflow-hidden bg-gradient-to-br from-[#071a45] via-[#12378a] to-[#0d7a73] md:grid-cols-2">
      <div className="animate-float absolute -left-24 top-10 h-80 w-80 rounded-full bg-fuchsia-500/30 blur-3xl" />
      <div className="animate-float absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-amber-400/20 blur-3xl [animation-delay:3s]" />
      <div className="animate-float absolute -right-24 top-1/4 h-80 w-80 rounded-full bg-cyan-400/30 blur-3xl [animation-delay:5s]" />
      <section className="relative hidden flex-col justify-between p-12 text-white md:flex">
        <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-xl font-extrabold text-navy shadow-lg">C</div>
          <div className="text-lg font-bold">Ceylinco General Insurance</div></div>
        <div>
          <h1 className="max-w-md text-5xl font-extrabold leading-tight">Every salvage item, <span className="bg-gradient-to-r from-amber-300 to-pink-300 bg-clip-text text-transparent">from tender to receipt.</span></h1>
          <p className="mt-4 max-w-md text-sky-100">Upload stock, run tender sales and print customer receipts for motor and non-motor salvage in one place.</p>
          <div className="mt-6 flex max-w-md flex-wrap gap-2 text-sm font-medium">
            {[["🚗 Motor stock", "bg-blue-500/30"], ["📦 Non-motor stock", "bg-violet-500/30"], ["🧾 Instant receipts", "bg-amber-500/30"], ["📈 Live reports", "bg-emerald-500/30"]].map(([t, c]) => <span key={t} className={`rounded-full px-4 py-1.5 backdrop-blur ${c}`}>{t}</span>)}
          </div>
        </div>
        <div className="text-sm text-sky-200">Salvage Sale Portal</div>
      </section>
      <section className="relative flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white/95 p-8 shadow-2xl ring-1 ring-white/50">
          <div className="h-1.5 w-16 rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-violet-500" />
          <div><h2 className="text-2xl font-extrabold">Welcome back</h2><p className="text-sm text-slate-500">Sign in to the Salvage Sale Portal</p></div>
          <label className="block text-sm font-medium">Username<input name="username" required autoComplete="username" className="input mt-1" /></label>
          <label className="block text-sm font-medium">Password<input name="password" type="password" required autoComplete="current-password" className="input mt-1" /></label>
          {err && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>}
          <button disabled={busy} className="btn btn-primary w-full py-2.5">{busy ? "Signing in…" : "Sign in"}</button>
          <p className="text-center text-sm text-slate-600">New cashier? <Link href="/signup" className="font-semibold text-steel underline">Create an account</Link></p>
        </form>
      </section>
    </main>
  );
}
