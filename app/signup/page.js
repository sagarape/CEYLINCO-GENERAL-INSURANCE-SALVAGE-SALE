"use client";
import { useState } from "react";
import Link from "next/link";

export default function Signup() {
  const [err, setErr] = useState(""), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr("");
    const f = Object.fromEntries(new FormData(e.target));
    if (f.password !== f.confirm) return setErr("The two passwords do not match");
    setBusy(true);
    const r = await fetch("/api/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    if (r.ok) setDone(true); else { setErr((await r.json()).error); setBusy(false); }
  }
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#071a45] via-[#12378a] to-[#0d7a73] p-6">
      <div className="w-full max-w-sm rounded-3xl bg-white/95 p-7 shadow-2xl">
        {done ? (
          <div className="space-y-3"><h1 className="text-xl font-bold">Account created</h1>
            <p className="text-sm text-slate-600">An admin must approve your account before you can sign in. Ask the admin to approve it, then sign in.</p>
            <Link href="/login" className="btn btn-primary block text-center">Back to sign in</Link></div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <h1 className="text-xl font-bold">Create an account</h1>
            <label className="block text-sm font-medium">Full name<input name="name" required className="input mt-1" /></label>
            <label className="block text-sm font-medium">Username<input name="username" required autoComplete="username" className="input mt-1" /></label>
            <label className="block text-sm font-medium">Password (8+ characters)<input name="password" type="password" required minLength={8} autoComplete="new-password" className="input mt-1" /></label>
            <label className="block text-sm font-medium">Confirm password<input name="confirm" type="password" required autoComplete="new-password" className="input mt-1" /></label>
            {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>}
            <button disabled={busy} className="btn btn-primary w-full">{busy ? "Creating…" : "Create account"}</button>
            <p className="text-center text-sm"><Link href="/login" className="text-steel underline">I already have an account</Link></p>
          </form>)}
      </div>
    </main>
  );
}
