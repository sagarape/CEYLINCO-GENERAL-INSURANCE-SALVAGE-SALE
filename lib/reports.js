// Report queries. Dates are Sri Lanka local dates (UTC+5:30), both ends inclusive.
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
export const TYPES = { cashier: "Cashier-wise sales", category: "Motor vs Non-motor sales", sold: "Sold items", customer: "Employee / customer-wise sales", balance: "Balance items (remaining stock)", tender: "Tender summary" };
export const SALES_TYPES = ["cashier", "category", "sold", "customer"];

export function range(sp) {
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  let from = ok(sp.from) ? sp.from : today(), to = ok(sp.to) ? sp.to : today();
  if (from > to) [from, to] = [to, from];
  return { from, to, category: ["motor", "non_motor"].includes(sp.category) ? sp.category : "" };
}
function where({ from, to, category }, cashier) {
  const w = ["date(s.created_at,'+330 minutes') BETWEEN ? AND ?"], args = [from, to];
  if (category) { w.push("s.category=?"); args.push(category); }
  if (cashier) { w.push("s.cashier=?"); args.push(cashier); }
  return { sql: w.join(" AND "), args };
}
const num = (v) => Number(v || 0);
const label = (c) => (c === "motor" ? "Motor" : "Non-motor");

/** Returns { type, title, r, columns, rows (arrays), moneyCols, hasTotal, tenders } for any report */
export async function build(db, sp, cashier) {
  const type = TYPES[sp.type] ? sp.type : "cashier", r = range(sp), w = where(r, cashier);
  const base = `FROM sales s JOIN sale_items si ON si.sale_id=s.id WHERE ${w.sql}`;
  const q = async (sql, args = w.args) => (await db.execute({ sql, args })).rows.map((x) => ({ ...x }));
  const out = { type, title: TYPES[type], r, columns: [], rows: [], moneyCols: [], hasTotal: false, tenders: [] };
  const withTotal = (rows, sums) => {
    if (!rows.length) return rows;
    const t = rows[0].map(() => ""); t[0] = "Total"; sums.forEach((i) => (t[i] = rows.reduce((a, x) => a + num(x[i]), 0)));
    out.hasTotal = true; return [...rows, t];
  };

  if (type === "cashier") {
    const d = await q(`SELECT s.cashier_name n, COUNT(DISTINCT s.id) rc, COUNT(si.id) it,
      COALESCE(SUM(CASE WHEN s.category='motor' THEN si.amount END),0) m, COALESCE(SUM(CASE WHEN s.category='non_motor' THEN si.amount END),0) nm,
      COALESCE(SUM(si.amount),0) t ${base} GROUP BY s.cashier, s.cashier_name ORDER BY t DESC`);
    out.columns = ["Cashier", "Receipts", "Items", "Motor (Rs.)", "Non-motor (Rs.)", "Total (Rs.)"]; out.moneyCols = [3, 4, 5];
    out.rows = withTotal(d.map((x) => [x.n, x.rc, x.it, x.m, x.nm, x.t]), [1, 2, 3, 4, 5]);
  } else if (type === "category") {
    const d = await q(`SELECT s.category c, COUNT(DISTINCT s.id) rc, COUNT(si.id) it, SUM(si.amount) t ${base} GROUP BY s.category`);
    out.columns = ["Type", "Receipts", "Items", "Total (Rs.)"]; out.moneyCols = [3];
    out.rows = withTotal(d.map((x) => [label(x.c), x.rc, x.it, x.t]), [1, 2, 3]);
  } else if (type === "sold") {
    const d = await q(`SELECT s.receipt_no, datetime(s.created_at,'+330 minutes') dt, s.cashier_name, s.category, s.customer_id, s.customer_name, s.customer_phone,
      si.item_no, si.description, si.amount ${base} ORDER BY s.id, si.id`);
    out.columns = ["Receipt", "Date & time", "Cashier", "Type", "Customer / ID", "Customer name", "Telephone", "Item No", "Description", "Amount (Rs.)"]; out.moneyCols = [9];
    out.rows = withTotal(d.map((x) => [x.receipt_no, x.dt, x.cashier_name, label(x.category), x.customer_id, x.customer_name, x.customer_phone, x.item_no, x.description, x.amount]), [9]);
  } else if (type === "customer") {
    const d = await q(`SELECT COALESCE(s.customer_id,'-') cid, COALESCE(MAX(s.customer_name),'-') n, COALESCE(MAX(s.customer_phone),'-') ph,
      COUNT(DISTINCT s.id) rc, COUNT(si.id) it, SUM(si.amount) t ${base} GROUP BY COALESCE(s.customer_id, s.customer_name) ORDER BY t DESC`);
    out.columns = ["Customer / Employee ID", "Name", "Telephone", "Receipts", "Items", "Total (Rs.)"]; out.moneyCols = [5];
    out.rows = withTotal(d.map((x) => [x.cid, x.n, x.ph, x.rc, x.it, x.t]), [3, 4, 5]);
  } else if (type === "balance") {
    // Columns come from the uploaded Excel headings
    const cat = r.category, tender = sp.tender || "";
    const st = await q(`SELECT category, data FROM stock_items WHERE status='available' ${cat ? "AND category=?" : ""} ${tender ? "AND tender_date=?" : ""} ORDER BY category, tender_date, id`,
      [...(cat ? [cat] : []), ...(tender ? [tender] : [])]);
    const heads = [], parsed = st.map((x) => { const d = JSON.parse(x.data); for (const k of Object.keys(d)) if (k !== "__map" && !heads.includes(k)) heads.push(k); return [x.category, d]; });
    out.columns = ["Type", ...heads]; out.rows = parsed.map(([c, d]) => [label(c), ...heads.map((h) => d[h] ?? "")]);
    out.tenders = (await q("SELECT DISTINCT tender_date t FROM stock_items WHERE tender_date IS NOT NULL ORDER BY t DESC", [])).map((x) => x.t);
  } else {
    const cat = r.category, a = cat ? [cat] : [];
    const stock = await q(`SELECT category, COALESCE(tender_date,'(no date)') td, COUNT(*) total, SUM(status='sold') sold, SUM(status='available') avail
      FROM stock_items ${cat ? "WHERE category=?" : ""} GROUP BY category, td ORDER BY td DESC`, a);
    const val = await q(`SELECT st.category, COALESCE(st.tender_date,'(no date)') td, SUM(si.amount) v FROM sale_items si JOIN stock_items st ON st.id=si.item_id GROUP BY 1,2`, []);
    out.columns = ["Type", "Tender date", "Items uploaded", "Sold", "Remaining", "Sales value (Rs.)"]; out.moneyCols = [5];
    out.rows = withTotal(stock.map((x) => [label(x.category), x.td, x.total, num(x.sold), num(x.avail), num(val.find((v) => v.category === x.category && v.td === x.td)?.v)]), [2, 3, 4, 5]);
  }
  return out;
}
