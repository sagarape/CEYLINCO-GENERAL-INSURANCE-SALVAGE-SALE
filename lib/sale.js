// One receipt = one atomic batch. Each unit/item is claimed with a conditional statement, and a guard row
// (CHECK ok=1) aborts the whole batch if any line could not be claimed, so two cashiers can never sell the same stock.
export function saleStatements({ token, cat, nm, rows, byId, tenders, ymd, emp, custId, custName, phone, total, user, userName, now, label }) {
  const avail = nm
    ? "status='available' AND quantity>=1 AND (quantity>1 OR held_by IS NULL OR held_by=? OR held_until<?)"   // non-motor: QTY balance
    : "status='available' AND (held_by IS NULL OR held_by=? OR held_until<?)";                                  // motor: whole item
  const own = [user, now], sid = "(SELECT id FROM sales WHERE sale_token=?)";
  const st = [{
    sql: `INSERT INTO sales (receipt_no, sale_token, category, tender_dates, customer_id, customer_name, customer_phone, emp_no, emp_epf, emp_dept, emp_designation, emp_type, cashier, cashier_name, total)
          VALUES ('TMP',?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    args: [token, cat, tenders, custId || null, custName || null, phone || null, emp?.emp_no ?? null, emp?.epf_no ?? null, emp?.department ?? null, emp?.designation ?? null, emp?.emp_type ?? null, user, userName, total] }];
  for (const it of rows) {
    st.push({ sql: `INSERT INTO sale_items (sale_id, item_id, item_no, description, quantity, amount, tender_date, base_value, base_item_no, qty_deducted)
                    SELECT ${sid}, id, ?, ?, ?, ?, ?, ?, ?, ? FROM stock_items WHERE id=? AND ${avail}`,
      args: [token, label(it), it.description, nm ? 1 : it.quantity, byId[Number(it.id)], it.tender_date, Number(it.tec_value ?? it.est_value ?? 0), String(it.item_no), nm ? 1 : 0, it.id, ...own] });
    st.push({ sql: `UPDATE stock_items SET ${nm ? "quantity=quantity-1, status=CASE WHEN quantity-1<=0 THEN 'sold' ELSE 'available' END" : "status='sold'"}, held_by=NULL, held_until=NULL
                    WHERE id=? AND ${avail} AND EXISTS (SELECT 1 FROM sale_items WHERE sale_id=${sid} AND item_id=?)`,
      args: [it.id, ...own, token, it.id] });
  }
  st.push({ sql: `INSERT INTO sale_guard (ok) SELECT CASE WHEN (SELECT COUNT(*) FROM sale_items WHERE sale_id=${sid}) = ? THEN 1 ELSE 0 END`, args: [token, rows.length] });
  st.push({ sql: "UPDATE sales SET receipt_no='RC-'||?||'-'||printf('%05d', id) WHERE sale_token=?", args: [ymd, token] });
  st.push({ sql: "DELETE FROM sale_guard", args: [] });
  return st;
}
