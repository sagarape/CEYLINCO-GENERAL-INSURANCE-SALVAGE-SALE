"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Toast from "@/components/Toast";

export default function EmployeeUpload() {
  const router = useRouter(), [busy, setBusy] = useState(false), [toast, setToast] = useState(null), [res, setRes] = useState(null);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setToast(null); setRes(null);
    const r = await fetch("/api/employees/upload", { method: "POST", body: new FormData(e.target) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setToast({ ok: false, msg: j.error });
    setRes(j); setToast({ ok: true, msg: `${j.added} new employees added.` }); e.target.reset(); router.refresh();
  }
  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <label className="text-sm font-medium">Employee list (.xlsx)<input name="file" type="file" required accept=".xlsx,.xls" className="input mt-1" /></label>
        <button disabled={busy} className="btn btn-primary">{busy ? "Uploading…" : "Upload employee list"}</button>
      </form>
      <Toast t={toast} />
      {res && <p className="rounded-2xl bg-white p-4 text-sm text-slate-700">Rows read: <b>{res.total}</b> · New added: <b>{res.added}</b> · Already in the list (left unchanged): <b>{res.already}</b> · Without EMP_ID (skipped): <b>{res.noId}</b> · Repeated in the file: <b>{res.dupInFile}</b> · Sheet: {res.sheet}</p>}
    </div>
  );
}
