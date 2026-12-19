import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import StockTable from "@/components/StockTable";

export const dynamic = "force-dynamic";
const TITLES = { motor: "Motor salvage stock", non_motor: "Non-motor salvage stock" };

export default async function StockPage({ params, searchParams }) {
  if (!TITLES[params.category]) notFound();
  const s = await getSession(), db = await getDb();
  const status = ["available", "sold"].includes(searchParams.status) ? searchParams.status : "all";
  const { rows } = await db.execute({
    sql: `SELECT * FROM stock_items WHERE category=? ${status === "all" ? "" : "AND status=?"} ORDER BY id`,
    args: status === "all" ? [params.category] : [params.category, status] });
  // Columns come from the uploaded headings, in first-seen order
  const headings = [];
  const items = rows.map((r) => {
    const data = JSON.parse(r.data);
    if (data.__map?.quantity) data[data.__map.quantity] = r.quantity; // live balance, not the uploaded number
    for (const k of Object.keys(data)) if (k !== "__map" && !headings.includes(k)) headings.push(k);
    return { id: Number(r.id), status: r.status, item_no: r.item_no, item_type: r.item_type, description: r.description,
      quantity: r.quantity, est_value: r.est_value, tender_date: r.tender_date, data };
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{TITLES[params.category]}</h1>
      <div className="flex gap-2 text-sm">
        {["all", "available", "sold"].map((st) => (
          <a key={st} href={`?status=${st}`} className={`rounded-full px-3 py-1 capitalize ${st === status ? "bg-navy text-white" : "bg-white text-slate-700"}`}>{st}</a>))}
      </div>
      <StockTable headings={headings} items={items} isAdmin={s.role === "admin"} />
    </div>
  );
}
