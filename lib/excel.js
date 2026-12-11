// Flexible heading detection: maps common spellings to core fields; every other column is kept as-is.
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const ALIASES = {
  item_no: ["itemno", "itemnumber", "item", "lotno", "lot", "itemid", "no"],
  item_type: ["itemtype", "type", "category", "class"],
  description: ["description", "itemdescription", "details", "particulars"],
  quantity: ["quantity", "qty", "units"],
  est_value: ["estimatedvalue", "estvalue", "estimatedprice", "reserveprice", "value", "price"],
  tender_date: ["tenderdate", "dateoftender", "tender", "saledate"],
};
/** headings[] -> { item_no: colIndex, ... } (first match wins, each column used once) */
export function mapHeadings(headings) {
  const map = {}, used = new Set();
  for (const [field, names] of Object.entries(ALIASES)) {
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
