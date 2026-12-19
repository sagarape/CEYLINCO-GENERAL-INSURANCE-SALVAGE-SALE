"use client";
import { useState } from "react";
import Toast from "@/components/Toast";

export default function UploadPage() {
  const [busy, setBusy] = useState(false), [toast, setToast] = useState(null), [res, setRes] = useState(null);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setToast(null); setRes(null);
    const r = await fetch("/api/stock/upload", { method: "POST", body: new FormData(e.target) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setToast({ ok: false, msg: j.error });
    setRes(j); setToast({ ok: true, msg: `${j.inserted} items added from sheet "${j.sheet}", ${j.skipped} skipped (blank or already in stock).` });
    e.target.reset();
  }
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Upload stock</h1>
      <p className="text-sm text-slate-600">Non-motor: SALVAGE_SALE_DATE, ITEM_NO, ITEM_NAME, QTY, ITEM_SALE_AMT, COMPANY_NAME, LOCATION, SERIAL_NO, ITEM_BRAND_ (QTY is the stock balance; each receipt reduces it by 1). Motor columns: SALVAGE_SALE_DATE, ITEM_NO, SUB_ITEM_NO, ITEM_NAME, ITEM_SALE_AMT, COMPANY_NAME, LOCATION, SERIAL_NO, ITEM_BRAND_ and for motor also LOT_NO, VEHICLE_NO, BRANCH, TEC_VALUE. Any column may be blank; a row only needs ITEM_NO (or LOT_NO / VEHICLE_NO). The heading row is found automatically, even on a later sheet. Download a template: <a className="text-steel underline" href="/templates/motor-salvage-template.xlsx">motor</a>, <a className="text-steel underline" href="/templates/non-motor-salvage-template.xlsx">non-motor</a>.</p>
      <form onSubmit={submit} className="space-y-4 rounded-lg bg-white p-5 shadow-sm">
        <label className="block text-sm font-medium">Stock type
          <select name="category" className="input mt-1"><option value="motor">Motor salvage</option><option value="non_motor">Non-motor salvage</option></select></label>
        <label className="block text-sm font-medium">Excel file (.xlsx, .xls)
          <input name="file" type="file" required accept=".xlsx,.xls" className="input mt-1" /></label>
        <button disabled={busy} className="btn btn-primary">{busy ? "Uploading…" : "Upload stock"}</button>
      </form>
      <Toast t={toast} />
      {res && (
        <div className="rounded-lg bg-white p-5 text-sm shadow-sm">
          <div className="font-semibold">Detected headings</div>
          <p className="mt-1 text-slate-600">{res.headings.join(", ")}</p>
          <div className="mt-3 font-semibold">Matched to</div>
          <ul className="mt-1 text-slate-600">{Object.entries(res.mapped).map(([f, h]) => <li key={f}>{f.replace("_", " ")}: {h}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
