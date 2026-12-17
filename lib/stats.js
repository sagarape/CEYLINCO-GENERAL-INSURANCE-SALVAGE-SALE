import { today } from "@/lib/reports";

// Dashboard numbers. cashier = username to limit to one cashier's own sales (null = everyone).
export async function dashboardStats(db, cashier) {
  const t = today(), c = cashier ? " AND s.cashier=?" : "", ca = cashier ? [cashier] : [];
  const q = async (sql, args = []) => (await db.execute({ sql, args })).rows.map((x) => ({ ...x }));
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.parse(t + "T00:00:00Z") - (13 - i) * 864e5).toISOString().slice(0, 10));
  const [stock, tot, td, daily, byCashier, byCat] = await Promise.all([
    q("SELECT category, status, COUNT(*) n, COALESCE(SUM(est_value),0) v FROM stock_items GROUP BY category, status"),
    q(`SELECT COALESCE(SUM(s.total),0) v, COUNT(*) n FROM sales s WHERE 1=1${c}`, ca),
    q(`SELECT COALESCE(SUM(s.total),0) v, COUNT(*) n FROM sales s WHERE date(s.created_at,'+330 minutes')=?${c}`, [t, ...ca]),
    q(`SELECT date(s.created_at,'+330 minutes') d, SUM(s.total) v FROM sales s WHERE date(s.created_at,'+330 minutes')>=?${c} GROUP BY d`, [days[0], ...ca]),
    q(`SELECT s.cashier_name n, SUM(s.total) v FROM sales s WHERE 1=1${c} GROUP BY s.cashier, s.cashier_name ORDER BY v DESC LIMIT 8`, ca),
    q(`SELECT s.category c, SUM(s.total) v FROM sales s WHERE 1=1${c} GROUP BY s.category`, ca),
  ]);
  return { stock, tot: tot[0], today: td[0], byCashier, byCat,
    days: days.map((d) => ({ label: d.slice(8), full: d, value: Number(daily.find((x) => x.d === d)?.v || 0) })) };
}
