"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteReceipt({ id, no, small }) {
  const router = useRouter(), [open, setOpen] = useState(false), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch(`/api/receipts/${id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (r.ok) { setOpen(false); router.push("/dashboard/receipts"); router.refresh(); } else { setErr((await r.json()).error); setBusy(false); }
  }
  return (<>
    <button className={small ? "text-red-700 hover:underline" : "btn bg-red-600 text-white hover:bg-red-700"} onClick={() => setOpen(true)}>Delete{small ? "" : " receipt"}</button>
    {open && (
      <div className="no-print fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
        <form onSubmit={go} className="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 text-left">
          <h2 className="font-bold">Delete receipt {no}?</h2>
          <p className="text-sm text-slate-600">The items on it go back to available stock. Enter your admin password to confirm.</p>
          <input type="password" autoFocus required className="input" placeholder="Admin password" value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{err}</p>}
          <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
            <button disabled={busy} className="btn bg-red-600 text-white hover:bg-red-700">{busy ? "Deleting…" : "Delete"}</button></div>
        </form>
      </div>)}
  </>);
}
