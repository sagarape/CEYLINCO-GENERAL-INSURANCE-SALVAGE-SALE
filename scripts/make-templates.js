// Generates the sample upload templates: npm run templates
const XLSX = require("xlsx");
const BASE = ["SALVAGE_SALE_DATE", "ITEM_NO", "SUB_ITEM_NO", "ITEM_NAME", "ITEM_SALE_AMT", "COMPANY_NAME", "LOCATION", "SERIAL_NO", "ITEM_BRAND_"];
const NONMOTOR = ["SALVAGE_SALE_DATE", "ITEM_NO", "ITEM_NAME", "QTY", "ITEM_SALE_AMT", "COMPANY_NAME", "LOCATION", "SERIAL_NO", "ITEM_BRAND_"];
const MOTOR = [...BASE, "LOT_NO", "VEHICLE_NO", "BRANCH", "TEC_VALUE"];
const make = (file, cols, rows) => { const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map((r) => Object.fromEntries(cols.map((c, i) => [c, r[i] ?? ""])))), "Stock"); XLSX.writeFile(wb, `public/templates/${file}`); };
make("motor-salvage-template.xlsx", MOTOR, [
  ["2026-12-20", "M-001", "", "Toyota Axio - front damage", 450000, "ABC Motors", "Colombo yard", "NZE141-1234567", "Toyota", "L-01", "CAB-1234", "Colombo", 520000],
  ["2026-12-20", "M-002", "", "Honda Dio - accident salvage", 60000, "", "Negombo yard", "", "Honda", "L-02", "BCD-5678", "Negombo", 75000],
]);
make("non-motor-salvage-template.xlsx", NONMOTOR, [
  ["2026-12-20", "L", "Laptop (fire damaged)", 100, 15000, "Sunrise Traders", "Head Office", "", "Dell"],
  ["2026-12-20", "N-002", "Office chairs", 10, 2000, "Metro Furniture", "Kandy Branch", "", ""],
  ["2026-12-20", "N-003", "Grinder", 1, 56000, "CIC", "Panadura", "G125", "WOO"],
]);
