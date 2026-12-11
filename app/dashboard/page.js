import Link from "next/link";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const db = await getDb();
  const { rows } = await db.execute(`SELECT category, status, COUNT(*) n, COALESCE(SUM(est_value),0) v FROM stock_items GROUP BY category, status`);
  const get = (c, st) => rows.find((r) => r.category === c && r.status === st) || { n: 0, v: 0 };
  const cards = [["motor", "Motor salvage"], ["non_motor", "Non-motor salvage"]];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        {cards.map(([c, label]) => (
          <Link key={c} href={`/dashboard/stock/${c}`} className="rounded-lg border-l-4 border-ochre bg-white p-5 shadow-sm hover:shadow">
            <div className="text-sm font-medium text-slate-500">{label}</div>
            <div className="mt-2 text-3xl font-bold">{Number(get(c, "available").n)} <span className="text-base font-normal text-slate-500">items available</span></div>
            <div className="mt-1 text-sm text-slate-600">Estimated value Rs. {Number(get(c, "available").v).toLocaleString()} · {Number(get(c, "sold").n)} sold</div>
          </Link>
        ))}
      </div>
      <p className="text-sm text-slate-500">Sales totals, cashier performance and charts will appear here once the sales module is added.</p>
    </div>
  );
}
