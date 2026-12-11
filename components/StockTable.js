"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Toast from "@/components/Toast";

const FIELDS = [["item_type", "Item type"], ["description", "Description"], ["quantity", "Quantity"], ["est_value", "Estimated value"], ["tender_date", "Tender date"]];

// Dynamic columns = uploaded Excel headings. Admin sees Edit/Delete; cashiers get a read-only view.
export default function StockTable({ headings, items, isAdmin }) {
  const router = useRouter();
  const [q, setQ] = useState(""), [edit, setEdit] = useState(null), [toast, setToast] = useState(null);
  const shown = items.filter((i) => !q || JSON.stringify(i.data).toLowerCase().includes(q.toLowerCase()));

  async function save(e) {
    e.preventDefault();
    const r = await fetch(`/api/stock/${edit.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(edit) });
    setToast(r.ok ? { ok: true, msg: "Item updated" } : { ok: false, msg: (await r.json()).error });
    if (r.ok) { setEdit(null); router.refresh(); }
  }
  async function remove(i) {
    if (!confirm(`Delete item ${i.item_no}? This cannot be undone.`)) return;
    const r = await fetch(`/api/stock/${i.id}`, { method: "DELETE" });
    setToast(r.ok ? { ok: true, msg: "Item deleted" } : { ok: false, msg: (await r.json()).error });
    if (r.ok) router.refresh();
  }
  if (!items.length) return <p className="rounded-lg bg-white p-6 text-sm text-slate-600">No stock here yet. {isAdmin ? "Upload an Excel file to add items." : "Ask the admin to upload stock."}</p>;
  return (
    <div className="space-y-3">
      <input className="input max-w-xs" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
      <Toast t={toast} />
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr>
            {headings.map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-semibold">{h}</th>)}
            <th className="px-3 py-2 font-semibold">Status</th>{isAdmin && <th className="px-3 py-2" />}
          </tr></thead>
          <tbody>{shown.map((i) => (
            <tr key={i.id} className="border-t border-slate-100">
              {headings.map((h) => <td key={h} className="whitespace-nowrap px-3 py-2">{String(i.data[h] ?? "")}</td>)}
              <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${i.status === "sold" ? "bg-slate-200" : "bg-emerald-100 text-emerald-800"}`}>{i.status}</span></td>
              {isAdmin && <td className="whitespace-nowrap px-3 py-2 text-right">
                <button className="mr-3 text-steel hover:underline" onClick={() => setEdit({ ...i })}>Edit</button>
                <button className="text-red-700 hover:underline" onClick={() => remove(i)}>Delete</button></td>}
            </tr>))}</tbody>
        </table>
      </div>
      {edit && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={save} className="w-full max-w-md space-y-3 rounded-lg bg-white p-5">
            <h2 className="font-bold">Edit item {edit.item_no}</h2>
            {FIELDS.map(([k, label]) => (
              <label key={k} className="block text-sm font-medium">{label}
                <input className="input mt-1" value={edit[k] ?? ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></label>))}
            <div className="flex justify-end gap-2"><button type="button" className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary">Save changes</button></div>
          </form>
        </div>)}
    </div>
  );
}
