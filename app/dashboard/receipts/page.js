import Link from "next/link";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import DeleteReceipt from "@/components/DeleteReceipt";

export const dynamic = "force-dynamic";

export default async function Receipts() {
  const s = await getSession(), db = await getDb(), admin = s.role === "admin";
  const { rows } = await db.execute({ sql: `SELECT * FROM sales ${admin ? "" : "WHERE cashier=?"} ORDER BY id DESC LIMIT 200`, args: admin ? [] : [s.username] });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{admin ? "All receipts" : "My receipts"}</h1>
      {!rows.length ? <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">No sales yet.</p> : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full text-left text-sm">
          <thead className="bg-gradient-to-r from-navy to-steel text-white"><tr><th className="px-3 py-2">Receipt</th><th>Type</th><th>Customer / ID</th><th>Telephone</th><th>Cashier</th><th className="text-right">Total (Rs.)</th>{admin && <th />}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-slate-100">
            <td className="px-3 py-2"><Link className="text-steel underline" href={`/dashboard/receipt/${r.id}`}>{r.receipt_no}</Link></td>
            <td className="capitalize">{r.category.replace("_", "-")}</td><td>{r.customer_name || r.customer_id}</td><td>{r.customer_phone || "-"}</td><td>{r.cashier_name}</td>
            <td className="text-right">{Number(r.total).toLocaleString()}</td>
            {admin && <td className="px-3 text-right"><DeleteReceipt id={Number(r.id)} no={r.receipt_no} small /></td>}</tr>)}</tbody></table></div>)}
    </div>
  );
}
