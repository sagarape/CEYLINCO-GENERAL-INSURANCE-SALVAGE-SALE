import { where } from "@/lib/reports";

// Totals for a date range: sales, items, base value and profit, plus daily and Motor/Non-motor splits
export async function totals(db, r, cashier) {
  const w = where(r, cashier);
  const from = `FROM sales s JOIN sale_items si ON si.sale_id=s.id LEFT JOIN stock_items st ON st.id=si.item_id WHERE ${w.sql}`;
  const q = async (sql) => (await db.execute({ sql, args: w.args })).rows.map((x) => ({ ...x }));
  const [t] = await q(`SELECT COUNT(DISTINCT s.id) rc, COUNT(si.id) it, COALESCE(SUM(si.amount),0) amt,
    COALESCE(SUM(COALESCE(si.base_value, st.tec_value, st.est_value, 0)),0) bv ${from}`);
  const daily = await q(`SELECT date(s.created_at,'+330 minutes') d, SUM(si.amount) v ${from} GROUP BY d ORDER BY d`);
  const cat = await q(`SELECT s.category c, SUM(si.amount) v ${from} GROUP BY s.category`);
  return { rc: Number(t.rc), it: Number(t.it), amt: Number(t.amt), bv: Number(t.bv), profit: Number(t.amt) - Number(t.bv),
    daily: daily.map((x) => ({ label: String(x.d).slice(5), full: x.d, value: Number(x.v) })), cat };
}
