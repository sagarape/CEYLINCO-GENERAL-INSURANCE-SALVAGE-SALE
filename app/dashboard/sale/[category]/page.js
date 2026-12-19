import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import SaleForm from "@/components/SaleForm";

export const dynamic = "force-dynamic";
const TITLES = { motor: "Motor salvage sale", non_motor: "Non-motor salvage sale" };

export default async function SalePage({ params }) {
  if (!TITLES[params.category]) notFound();
  const db = await getDb();
  const { rows } = await db.execute({ sql: "SELECT id,item_no,sub_item_no,description,quantity,est_value,tender_date FROM stock_items WHERE category=? AND status='available' AND (category!='non_motor' OR quantity>=1) ORDER BY tender_date, id", args: [params.category] });
  const items = rows.map((r) => ({ id: Number(r.id), item_no: r.sub_item_no ? `${r.item_no}/${r.sub_item_no}` : r.item_no, description: r.description, quantity: r.quantity, est_value: r.est_value, tender_date: r.tender_date }));
  const dates = [...new Set(items.map((i) => i.tender_date).filter(Boolean))];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{TITLES[params.category]}</h1>
      {params.category === "non_motor" && <p className="text-sm text-slate-600">An ID number can buy many different Item Nos on one receipt, but never the same Item No twice. Each receipt sells 1 unit and reduces the item's QTY balance. Single-unit items another cashier is handling are locked.</p>}
      <SaleForm category={params.category} items={items} dates={dates} />
    </div>
  );
}
