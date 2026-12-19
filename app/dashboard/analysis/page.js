import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { build, range, today } from "@/lib/reports";
import { totals } from "@/lib/analysis";
import { Stat, Card, Columns, HBars, Donut } from "@/components/Charts";

export const dynamic = "force-dynamic";
const TABS = { total: ["Total sales", "bg-sky-600"], tender: ["Tender-wise sales", "bg-violet-600"], cashier: ["Cashier-wise sales", "bg-emerald-600"], profit: ["Tender-wise profit", "bg-pink-600"] };
const rs = (n) => "Rs. " + Number(n).toLocaleString("en-LK", { maximumFractionDigits: 0 });
const fm = (n) => Number(n).toLocaleString("en-LK", { minimumFractionDigits: 2 });

function Table({ rep }) {
  return (<div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full text-left text-sm">
    <thead className="bg-gradient-to-r from-navy to-steel text-white"><tr>{rep.columns.map((c) => <th key={c} className="whitespace-nowrap px-3 py-2">{c}</th>)}</tr></thead>
    <tbody>{rep.rows.map((r, ri) => <tr key={ri} className={`border-t border-slate-100 ${rep.hasTotal && ri === rep.rows.length - 1 ? "bg-sky-50 font-bold" : ""}`}>
      {r.map((v, i) => <td key={i} className={`whitespace-nowrap px-3 py-2 ${rep.moneyCols.includes(i) ? "text-right" : ""}`}>{rep.moneyCols.includes(i) && v !== "" ? fm(v) : String(v ?? "")}</td>)}</tr>)}</tbody></table></div>);
}

export default async function Analysis({ searchParams }) {
  const s = await getSession(), admin = s.role === "admin", db = await getDb(), cashier = admin ? null : s.username;
  const tab = TABS[searchParams.tab] ? searchParams.tab : "total", t = today();
  const r = range({ ...searchParams, from: searchParams.from || new Date(Date.parse(t + "T00:00:00Z") - 29 * 864e5).toISOString().slice(0, 10), to: searchParams.to || t });
  let body;
  if (tab === "total") {
    const x = await totals(db, r, cashier), c = (k) => Number(x.cat.find((y) => y.c === k)?.v || 0);
    body = (<>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat tone="bg-gradient-to-br from-blue-600 to-sky-500" label="Total sales" value={rs(x.amt)} sub={`${x.rc} receipts`} />
        <Stat tone="bg-gradient-to-br from-violet-600 to-fuchsia-500" label="Items sold" value={x.it} />
        <Stat tone="bg-gradient-to-br from-amber-500 to-orange-500" label="Base value" value={rs(x.bv)} sub="TEC_VALUE / Excel amount" />
        <Stat tone={`bg-gradient-to-br ${x.profit >= 0 ? "from-emerald-600 to-teal-500" : "from-red-600 to-rose-500"}`} label="Profit" value={rs(x.profit)} sub="Sold amount minus base value" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><Card title="Sales per day"><Columns data={x.daily} /></Card></div>
        <Card title="Motor vs Non-motor"><Donut center="Sales" parts={[{ label: "Motor", value: c("motor"), color: "#2563eb", fmt: rs(c("motor")) }, { label: "Non-motor", value: c("non_motor"), color: "#c026d3", fmt: rs(c("non_motor")) }]} /></Card>
      </div></>);
  } else if (tab === "cashier") {
    const rep = await build(db, { ...searchParams, from: r.from, to: r.to, type: "cashier" }, cashier);
    body = (<><Card title="Sales by cashier"><HBars data={rep.rows.filter((_, i) => !(rep.hasTotal && i === rep.rows.length - 1)).map((x) => ({ label: x[0], value: Number(x[5]) }))} /></Card><Table rep={rep} /></>);
  } else {
    const rep = await build(db, { type: "tenderprofit", category: r.category }, cashier);
    const by = {}; rep.rows.filter((_, i) => !(rep.hasTotal && i === rep.rows.length - 1)).forEach((x) => { by[x[1]] = by[x[1]] || { sales: 0, profit: 0 }; by[x[1]].sales += Number(x[3]); by[x[1]].profit += Number(x[5]); });
    const key = tab === "profit" ? "profit" : "sales";
    body = (<><Card title={tab === "profit" ? "Profit by tender date" : "Sales by tender date"}><HBars data={Object.entries(by).map(([k, v]) => ({ label: k, value: Math.max(0, v[key]) }))} /></Card><Table rep={rep} /></>);
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Analysis</h1>
      <div className="no-print flex flex-wrap gap-2">{Object.entries(TABS).map(([k, [v, c]]) => (
        <Link key={k} href={`?tab=${k}&from=${r.from}&to=${r.to}&category=${r.category}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${k === tab ? `${c} text-white shadow` : "bg-white text-slate-700 hover:bg-slate-100"}`}>{v}</Link>))}</div>
      <form className="no-print flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <input type="hidden" name="tab" value={tab} />
        {(tab === "total" || tab === "cashier") && <><label className="text-sm font-medium">From<input type="date" name="from" defaultValue={r.from} className="input mt-1" /></label>
          <label className="text-sm font-medium">To<input type="date" name="to" defaultValue={r.to} className="input mt-1" /></label></>}
        <label className="text-sm font-medium">Type<select name="category" defaultValue={r.category} className="input mt-1"><option value="">Motor + Non-motor</option><option value="motor">Motor</option><option value="non_motor">Non-motor</option></select></label>
        <button className="btn btn-primary">Update</button>
      </form>
      {(tab === "tender" || tab === "profit") && <p className="text-sm text-slate-500">Tender tabs cover every tender date. Profit = sold amount minus base value (TEC_VALUE if given, otherwise the Excel sale amount).</p>}
      {body}
    </div>
  );
}
