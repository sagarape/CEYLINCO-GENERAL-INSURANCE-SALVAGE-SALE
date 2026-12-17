import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { dashboardStats } from "@/lib/stats";
import { Stat, Card, Columns, HBars, Donut } from "@/components/Charts";

export const dynamic = "force-dynamic";
const rs = (n) => "Rs. " + Number(n).toLocaleString("en-LK", { maximumFractionDigits: 0 });

export default async function Dashboard() {
  const s = await getSession(), admin = s.role === "admin";
  const d = await dashboardStats(await getDb(), admin ? null : s.username);
  const st = (c, status) => d.stock.find((r) => r.category === c && r.status === status) || { n: 0, v: 0 };
  const cat = (c) => Number(d.byCat.find((x) => x.c === c)?.v || 0);
  const stockDonut = (c, name) => (
    <Card title={`${name} stock`}><Donut center={<>{Number(st(c, "available").n) + Number(st(c, "sold").n)}<br />items</>}
      parts={[{ label: "Available", value: Number(st(c, "available").n), color: "#10b981" }, { label: "Sold", value: Number(st(c, "sold").n), color: "#f59e0b" }]} /></Card>);
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Welcome, {s.name}</h1><p className="text-sm text-slate-600">{admin ? "Everything across all cashiers" : "Your own sales"}</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat tone="bg-gradient-to-br from-blue-600 to-sky-500" label="Motor items available" value={Number(st("motor", "available").n)} sub={`Est. ${rs(st("motor", "available").v)}`} />
        <Stat tone="bg-gradient-to-br from-violet-600 to-fuchsia-500" label="Non-motor items available" value={Number(st("non_motor", "available").n)} sub={`Est. ${rs(st("non_motor", "available").v)}`} />
        <Stat tone="bg-gradient-to-br from-emerald-600 to-teal-500" label="Total sales" value={rs(d.tot.v)} sub={`${Number(d.tot.n)} receipts`} />
        <Stat tone="bg-gradient-to-br from-amber-500 to-orange-500" label="Today's sales" value={rs(d.today.v)} sub={`${Number(d.today.n)} receipts today`} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><Card title="Sales, last 14 days"><Columns data={d.days} /></Card></div>
        <Card title="Motor vs Non-motor sales"><Donut center={<>Sales</>} parts={[
          { label: "Motor", value: cat("motor"), color: "#2563eb", fmt: rs(cat("motor")) }, { label: "Non-motor", value: cat("non_motor"), color: "#c026d3", fmt: rs(cat("non_motor")) }]} /></Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={admin ? "Cashier performance" : "Your total"}><HBars data={d.byCashier.map((x) => ({ label: x.n, value: Number(x.v) }))} /></Card>
        {stockDonut("motor", "Motor")}{stockDonut("non_motor", "Non-motor")}
      </div>
    </div>
  );
}
