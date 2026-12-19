// Flexible heading detection: maps common spellings to core fields; every other column is kept as-is.
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const ALIASES = {
  item_no: ["itemno", "itemnumber", "item", "itemid", "no"],
  lot_no: ["lotno", "lot"],
  vehicle_no: ["vehicleno", "vehicle", "regno", "vehiclenumber"],
  tec_value: ["tecvalue", "technicalvalue", "tec"],
  sub_item_no: ["subitemno", "subitem", "subno"],
  item_type: ["itemtype", "type", "category", "class"],
  description: ["description", "itemname", "itemdescription", "details", "particulars"],
  quantity: ["quantity", "qty", "units"],
  est_value: ["itemsaleamt", "estimatedvalue", "estvalue", "estimatedprice", "reserveprice", "value", "price"],
  tender_date: ["salvagesaledate", "tenderdate", "dateoftender", "tender", "saledate"],
};
/** headings[] -> { item_no: colIndex, ... } (first match wins, each column used once) */
export function mapHeadings(headings, aliases = ALIASES) {
  const map = {}, used = new Set();
  for (const [field, names] of Object.entries(aliases)) {
    const i = headings.findIndex((h, idx) => !used.has(idx) && names.includes(norm(h)));
    if (i >= 0) { map[field] = i; used.add(i); }
  }
  return map;
}
/** Normalise a cell: dates -> yyyy-mm-dd, blanks -> null, strings trimmed */
export function cell(v) {
  if (v === null || v === undefined || v === "") return null;
  if (v instanceof Date) return new Date(v.getTime() + 12 * 3600e3).toISOString().slice(0, 10); // +12h avoids SheetJS off-by-one-day
  return typeof v === "string" ? v.trim() || null : v;
}
export const num = (v) => { const n = Number(String(v ?? "").replace(/,/g, "")); return v == null || Number.isNaN(n) ? null : n; };

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** Text dates (2026-12-20, 20/12/2026, 20-DEC-2026) -> yyyy-mm-dd; day comes first in dd/mm/yyyy */
export function normDate(v) {
  if (typeof v !== "string") return v ?? null;
  const p = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  let m;
  if ((m = v.match(/^(\d{4})-(\d{2})-(\d{2})/))) return p(m[1], m[2], m[3]);
  if ((m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))) return p(m[3], m[2], m[1]);
  if ((m = v.match(/^(\d{1,2})[\/\- ]([A-Za-z]{3})[A-Za-z]*[\/\- ](\d{2,4})/)) && MON[m[2].toLowerCase()])
    return p(m[3].length === 2 ? "20" + m[3] : m[3], MON[m[2].toLowerCase()], m[1]);
  return v;
}

/** Employee list headings: EPF No., EMP_ID, EMP No., Employee Name, Branch/ Department, Designation, Date of Joined, Permanent / Contract */
export const EMP_ALIASES = {
  emp_id: ["empid", "employeeid", "nic", "nicno", "idno", "idnumber"],
  epf_no: ["epfno", "epf", "epfnumber"],
  emp_no: ["empno", "employeeno", "employeenumber"],
  name: ["employeename", "name", "empname", "fullname"],
  department: ["branchdepartment", "department", "branch", "dept"],
  designation: ["designation", "position", "jobtitle"],
  joined: ["dateofjoined", "datejoined", "joineddate", "joined", "dateofjoining"],
  emp_type: ["permanentcontract", "employmenttype", "employeetype", "type"],
};
/** IDs are matched without spaces and in capitals (633540020v == 633540020V) */
export const normId = (v) => String(v ?? "").replace(/\s+/g, "").toUpperCase();
