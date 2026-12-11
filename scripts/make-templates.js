// Generates the sample upload templates: npm run templates
const XLSX = require("xlsx");
const make = (file, rows) => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Stock"); XLSX.writeFile(wb, `public/templates/${file}`); };
make("motor-salvage-template.xlsx", [
  { "Item No": "M-001", "Item Type": "Car", "Description": "Toyota Axio - front damage", "Vehicle No": "CAB-1234", "Quantity": 1, "Estimated Value": 450000, "Tender Date": "2026-12-20" },
  { "Item No": "M-002", "Item Type": "", "Description": "Honda Dio - accident salvage", "Vehicle No": "BCD-5678", "Quantity": 1, "Estimated Value": 60000, "Tender Date": "2026-12-20" },
]);
make("non-motor-salvage-template.xlsx", [
  { "Item No": "N-001", "Item Type": "Electronics", "Description": "Fire-damaged laptop", "Quantity": 1, "Estimated Value": 15000, "Tender Date": "2026-12-20" },
  { "Item No": "N-002", "Item Type": "", "Description": "Office chairs (lot of 10)", "Quantity": 10, "Estimated Value": 20000, "Tender Date": "2026-12-20" },
]);
