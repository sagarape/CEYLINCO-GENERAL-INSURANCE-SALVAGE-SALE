import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { build, TYPES, SALES_TYPES } from "@/lib/reports";
import ReportActions from "@/components/ReportActions";

export const dynamic = "force-dynamic";
const TAB = ["bg-sky-600", "bg-indigo-600", "bg-violet-600", "bg-emerald-600", "bg-pink-600", "bg-orange-600", "bg-amber-600", "bg-teal-600"];
const rs = (n) => Number(n).toLocaleString("en-LK", { minimumFractionDigits: 2 });

export default async function Reports({ searchParams }) {
  const s = await getSession(), admin = s.role === "admin";
  const rep = await build(await getDb(), searchParams, admin ? null : s.username);
  const { type, r } = rep, isSales = SALES_TYPES.includes(type);
  const shown = rep.rows.map((row) => row.map((v, i) => (rep.moneyCols.includes(i) && v !== "" ? rs(v) : v ?? "")));
  const sub = type === "tenderprofit" ? "All tender dates (profit = sold amount minus base value)" : isSales ? `${admin ? "All cashiers" : "Your sales"} · ${r.from} to ${r.to}${r.category ? ` · ${r.category === "motor" ? "Motor" : "Non-motor"}` : ""}` : "Stock position as at today";
  const qs = new URLSearchParams({ type, from: r.from, to: r.to, category: r.category, tender: searchParams.tender || "", cashier: searchParams.cashier || "" }).toString();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reports</h1>
      <div className="no-print flex flex-wrap gap-2">
        {Object.entries(TYPES).map(([k, v], i) => (
          <Link key={k} href={`?type=${k}`} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${k === type ? `${TAB[i]} text-white shadow` : "bg-white text-slate-700 hover:bg-slate-100"}`}>{v}</Link>))}
      </div>
      <form className="no-print flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <input type="hidden" name="type" value={type} />
        {isSales && <>
          <label className="text-sm font-medium">From<input type="date" name="from" defaultValue={r.from} className="input mt-1" /></label>
          <label className="text-sm font-medium">To<input type="date" name="to" defaultValue={r.to} className="input mt-1" /></label></>}
        {isSales && admin && <label className="text-sm font-medium">Cashier<select name="cashier" defaultValue={searchParams.cashier || ""} className="input mt-1"><option value="">All cashiers</option>{rep.cashiers.map((c) => <option key={c.username} value={c.username}>{c.name}</option>)}</select></label>}
        {type !== "category" && <label className="text-sm font-medium">Type<select name="category" defaultValue={r.category} className="input mt-1">
          <option value="">Motor + Non-motor</option><option value="motor">Motor</option><option value="non_motor">Non-motor</option></select></label>}
        {(type === "balance" || type === "tenderprofit") && <label className="text-sm font-medium">Tender date<select name="tender" defaultValue={searchParams.tender || ""} className="input mt-1">
          <option value="">All tender dates</option>{rep.tenders.map((t) => <option key={t}>{t}</option>)}</select></label>}
        <button className="btn btn-primary">Show report</button>
      </form>
      <h2 className="font-semibold">{rep.title} <span className="font-normal text-slate-500">· {sub}</span></h2>
      {!rep.rows.length ? <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">Nothing to show for these filters.</p> : (<>
        <ReportActions title={rep.title} sub={sub} columns={rep.columns} rows={shown} excelHref={`/api/reports/sales?${qs}`} />
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full text-left text-sm">
          <thead className="bg-gradient-to-r from-navy to-steel text-white"><tr>{rep.columns.map((c, i) => <th key={c + i} className={`whitespace-nowrap px-3 py-2 font-semibold ${rep.moneyCols.includes(i) ? "text-right" : ""}`}>{c}</th>)}</tr></thead>
          <tbody>{shown.map((row, ri) => (
            <tr key={ri} className={`border-t border-slate-100 ${rep.hasTotal && ri === shown.length - 1 ? "bg-sky-50 font-bold" : ""}`}>
              {row.map((v, i) => <td key={i} className={`whitespace-nowrap px-3 py-2 ${rep.moneyCols.includes(i) ? "text-right" : ""}`}>{String(v)}</td>)}</tr>))}</tbody></table></div></>)}
    </div>
  );
}
