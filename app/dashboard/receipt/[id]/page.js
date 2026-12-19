import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import DeleteReceipt from "@/components/DeleteReceipt";
import ReceiptActions from "@/components/ReceiptActions";

export const dynamic = "force-dynamic";
const when = (t) => new Date(String(t).replace(" ", "T") + "Z").toLocaleString("en-GB", { timeZone: "Asia/Colombo" });

export default async function Receipt({ params }) {
  const s = await getSession(), db = await getDb();
  const sale = (await db.execute({ sql: "SELECT * FROM sales WHERE id=?", args: [params.id] })).rows[0];
  if (!sale || (s.role !== "admin" && sale.cashier !== s.username)) notFound(); // cashiers see only their own
  const items = (await db.execute({ sql: "SELECT * FROM sale_items WHERE sale_id=?", args: [params.id] })).rows.map((r) => ({ ...r }));
  const plain = { ...sale }, w = when(sale.created_at), money = (n) => Number(n).toLocaleString("en-LK", { minimumFractionDigits: 2 });
  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap gap-2"><ReceiptActions sale={plain} items={items} when={w} />{s.role === "admin" && <DeleteReceipt id={Number(sale.id)} no={sale.receipt_no} />}</div>
      <article className="max-w-2xl rounded-lg bg-white p-8 shadow-sm print:shadow-none">
        <header className="flex items-start justify-between border-b-4 border-ochre pb-4">
          <div><div className="text-xl font-bold text-navy">Ceylinco General Insurance</div><div className="text-sm text-slate-500">Salvage Sale Receipt</div></div>
          <div className="text-right text-sm"><div className="font-bold">{sale.receipt_no}</div><div>{w}</div></div>
        </header>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-slate-500">Cashier</dt><dd>{sale.cashier_name}</dd></div>
          <div><dt className="text-slate-500">Customer / Employee ID</dt><dd>{sale.customer_id || "-"}</dd></div>
          <div><dt className="text-slate-500">Customer name</dt><dd>{sale.customer_name || "-"}</dd></div>
          <div><dt className="text-slate-500">Telephone</dt><dd>{sale.customer_phone || "-"}</dd></div>
          {sale.emp_dept && <><div><dt className="text-slate-500">Department</dt><dd>{sale.emp_dept}</dd></div>
          <div><dt className="text-slate-500">Designation</dt><dd>{sale.emp_designation || "-"}</dd></div>
          <div><dt className="text-slate-500">EMP No / EPF No</dt><dd>{sale.emp_no || "-"} / {sale.emp_epf || "-"}</dd></div>
          <div><dt className="text-slate-500">Employment</dt><dd>{sale.emp_type || "-"}</dd></div></>}
          <div><dt className="text-slate-500">Tender date</dt><dd>{sale.tender_dates || "-"}</dd></div>
        </dl>
        <table className="mt-5 w-full text-left text-sm">
          <thead className="border-b border-slate-300"><tr><th className="py-2">Item No</th><th>Description</th><th>Qty</th><th className="text-right">Amount (Rs.)</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id} className="border-b border-slate-100"><td className="py-2">{i.item_no}</td><td>{i.description}</td><td>{i.quantity}</td><td className="text-right">{money(i.amount)}</td></tr>)}</tbody>
        </table>
        <div className="mt-4 text-right text-lg font-bold">Total: Rs. {money(sale.total)}</div>
      </article>
    </div>
  );
}
