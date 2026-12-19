"use client";
import { useState } from "react";
import Toast from "@/components/Toast";

export default function SettingsForm({ initial }) {
  const [on, setOn] = useState(initial), [toast, setToast] = useState(null);
  async function save(v) {
    setOn(v);
    const r = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ allow_duplicate_override: v }) });
    setToast(r.ok ? { ok: true, msg: "Saved" } : { ok: false, msg: (await r.json()).error });
  }
  return (
    <div className="max-w-xl space-y-3 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="font-semibold">Duplicate ITEM_NO on non-motor sales</h2>
      <p className="text-sm text-slate-600">The cashier always sees "Duplicate item cannot be sale" when the same EMP_ID is sold the same ITEM_NO under one tender. Choose what happens next.</p>
      <label className="flex items-start gap-3 text-sm"><input type="radio" checked={!on} onChange={() => save(false)} className="mt-1" /><span><b>Disallow</b>: the receipt cannot be made until the duplicate item is removed.</span></label>
      <label className="flex items-start gap-3 text-sm"><input type="radio" checked={on} onChange={() => save(true)} className="mt-1" /><span><b>Allow</b>: the cashier can choose "Allow and sell anyway" (it is written to the activity log).</span></label>
      <Toast t={toast} />
    </div>
  );
}
