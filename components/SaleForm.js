"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Toast from "@/components/Toast";

export default function SaleForm({ category, items: first, dates }) {
  const router = useRouter(), nm = category === "non_motor";
  const [items, setItems] = useState(first);
  const post = (body) => fetch("/api/sales/hold", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
  const [date, setDate] = useState(""), [q, setQ] = useState(""), [cart, setCart] = useState([]);
  const [emp, setEmp] = useState(null), [dup, setDup] = useState(null);
  const [cust, setCust] = useState({ id: "", name: "", phone: "" }), [toast, setToast] = useState(null), [busy, setBusy] = useState(false);
  const cartRef = useRef([]), reqId = useRef(null);
  // Every 8s: keep my holds alive and refresh what other cashiers have taken
  useEffect(() => {
    async function tick() {
      const ids = cartRef.current.map((c) => c.id);
      if (ids.length) {
        const h = await post({ ids, action: "hold" });
        if (h.failed?.length) { setCart((cs) => cs.filter((c) => !h.failed.includes(c.id))); setToast({ ok: false, msg: "An item in your sale was taken by another cashier and was removed" }); }
      }
      const r = await fetch(`/api/sales/available?category=${category}`);
      if (r.ok) setItems((await r.json()).items);
    }
    const run = () => { if (!document.hidden) tick(); };
    run(); const t = setInterval(run, 15000); return () => clearInterval(t);
  }, [category]);
  async function add(i) {
    const h = await post({ ids: [i.id], action: "hold" });
    if (h.failed?.length) return setToast({ ok: false, msg: `Item ${i.item_no} was just taken by another cashier` });
    setToast(null); reqId.current = null; setCart((c) => [...c, { ...i, amount: i.est_value ?? 0 }]);
  }
  function drop(id) { reqId.current = null; setCart(cart.filter((x) => x.id !== id)); post({ ids: [id], action: "release" }); }
  const list = items.filter((i) => (!date || i.tender_date === date) && !cart.some((c) => c.id === i.id)
    && (!q || `${i.item_no} ${i.description || ""}`.toLowerCase().includes(q.toLowerCase())));
  cartRef.current = cart;
  const total = cart.reduce((t, c) => t + (Number(c.amount) || 0), 0);

  // Non-motor: after the EMP_ID is typed, fetch name / department / designation from the uploaded employee list
  useEffect(() => {
    if (!nm) return;
    const id = cust.id.replace(/\s+/g, "");
    if (id.length < 4) { setEmp(null); return; }
    const t = setTimeout(async () => {
      const r = await fetch(`/api/employees/lookup?id=${encodeURIComponent(id)}`);
      const j = r.ok ? await r.json() : { found: false };
      setEmp(j.found ? j.employee : { missing: true });
    }, 400);
    return () => clearTimeout(t);
  }, [cust.id, nm]);

  async function submit(override = false) {
    setBusy(true); setToast(null); setDup(null);
    const r = await fetch("/api/sales", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, customer_id: cust.id, customer_name: cust.name, customer_phone: cust.phone, override_duplicate: override, request_id: (reqId.current ??= crypto.randomUUID()), items: cart.map((c) => ({ id: c.id, amount: c.amount })) }) });
    const j = await r.json();
    if (r.ok) router.push(`/dashboard/receipt/${j.id}`);
    else if (j.duplicate) { setDup(j); setBusy(false); }
    else { setToast({ ok: false, msg: j.error }); setBusy(false); }
  }
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-3">
        <h2 className="font-semibold">Available items</h2>
        <div className="flex gap-2">
          <select className="input" value={date} onChange={(e) => setDate(e.target.value)}>
            <option value="">All tender dates</option>{dates.map((d) => <option key={d}>{d}</option>)}</select>
          <input className="input" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto rounded-lg bg-white shadow-sm">
          {list.length === 0 && <p className="p-4 text-sm text-slate-500">No available items match.</p>}
          {list.map((i) => (
            <button key={i.id} disabled={!!i.heldBy} onClick={() => add(i)} className="block w-full px-4 py-2 text-left text-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
              <span className="font-semibold">{i.item_no}</span> {i.description}
              <span className="block text-xs text-slate-500">Tender {i.tender_date || "n/a"} · Est. Rs. {Number(i.est_value || 0).toLocaleString()}{nm && <b className="text-emerald-700"> · Balance {Number(i.quantity)}</b>}{i.heldBy && <b className="text-amber-700"> · Being sold by {i.heldBy}</b>}</span>
            </button>))}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">Sale</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="input" placeholder={nm ? "EMP_ID / NIC (required)" : "Customer ID / NIC (optional)"} value={cust.id} onChange={(e) => setCust({ ...cust, id: e.target.value })} />
          <input className="input" placeholder={nm ? "Name (filled from employee list)" : "Customer name (required)"} disabled={nm && emp && !emp.missing} value={nm && emp && !emp.missing ? emp.name || "" : cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} />
          <input className="input" placeholder="Telephone no (optional)" inputMode="tel" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} />
        </div>
        {nm && emp && !emp.missing && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
            <div className="font-semibold">{emp.name}</div>
            <div>{emp.department || "-"} · {emp.designation || "-"}</div>
            <div className="text-xs text-emerald-800">EMP No {emp.emp_no || "-"} · EPF No {emp.epf_no || "-"} · {emp.emp_type || "-"}</div>
          </div>)}
        {nm && emp?.missing && <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">This ID is not in the employee list. You can still continue; type the name yourself.</p>}
        <div className="divide-y divide-slate-100 rounded-lg bg-white shadow-sm">
          {cart.length === 0 && <p className="p-4 text-sm text-slate-500">Pick items from the list to add them here.</p>}
          {cart.map((c) => (
            <div key={c.id} className="flex items-center gap-2 px-4 py-2 text-sm">
              <div className="min-w-0 flex-1"><div className="font-semibold">{c.item_no}{nm && <span className="ml-2 text-xs font-normal text-slate-500">1 unit (balance {Number(c.quantity)})</span>}</div><div className="truncate text-slate-500">{c.description}</div></div>
              <input aria-label={`Amount for ${c.item_no}`} type="number" min="0" className="input w-32" value={c.amount} onChange={(e) => setCart(cart.map((x) => x.id === c.id ? { ...x, amount: e.target.value } : x))} />
              <button className="text-red-700" onClick={() => drop(c.id)}>Remove</button>
            </div>))}
        </div>
        <div className="flex items-center justify-between text-lg font-bold"><span>Total</span><span>Rs. {total.toLocaleString()}</span></div>
        <Toast t={toast} />
        <button disabled={busy || !cart.length} onClick={() => submit(false)} className="btn btn-primary w-full">{busy ? "Completing…" : "Complete sale and get receipt"}</button>
      </section>
      {dup && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4">
          <div role="alertdialog" className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5">
            <h2 className="text-lg font-bold text-red-700">Duplicate item cannot be sale</h2>
            <p className="text-sm text-slate-600">This ID already has the same ITEM_NO under this tender:</p>
            <ul className="list-disc pl-5 text-sm font-semibold">{dup.items.map((x) => <li key={x}>{x}</li>)}</ul>
            {!dup.canOverride && <p className="rounded-lg bg-slate-100 p-2 text-sm">The admin has not allowed duplicate sales, so this receipt cannot be made. Remove the duplicate item to continue.</p>}
            <div className="flex justify-end gap-2">
              <button className="btn bg-slate-200" onClick={() => setDup(null)}>{dup.canOverride ? "Reject (do not sell)" : "OK"}</button>
              {dup.canOverride && <button className="btn bg-red-600 text-white hover:bg-red-700" onClick={() => submit(true)}>Allow and sell anyway</button>}
            </div>
          </div>
        </div>)}
    </div>
  );
}
