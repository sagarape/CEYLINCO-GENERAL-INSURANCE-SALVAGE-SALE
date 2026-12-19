"use client";
const fmt = (n) => Number(n).toLocaleString("en-LK", { minimumFractionDigits: 2 });

export default function ReceiptActions({ sale, items, when }) {
  async function pdf() {
    const { jsPDF } = await import("jspdf");
    const d = new jsPDF(); let y = 20;
    d.setFontSize(16).text("Ceylinco General Insurance", 14, y); y += 7;
    d.setFontSize(11).text("Salvage Sale Receipt", 14, y); y += 10;
    d.setFontSize(10);
    [`Receipt No: ${sale.receipt_no}`, `Date & time: ${when}`, `Cashier: ${sale.cashier_name}`,
     `Customer / Employee ID: ${sale.customer_id || "-"}`, `Customer name: ${sale.customer_name || "-"}`, `Telephone: ${sale.customer_phone || "-"}`,
     ...(sale.emp_dept ? [`Department: ${sale.emp_dept}`, `Designation: ${sale.emp_designation || "-"}`, `EMP No / EPF No: ${sale.emp_no || "-"} / ${sale.emp_epf || "-"}`] : []),
     ...(sale.emp_dept ? [`Department: ${sale.emp_dept}`, `Designation: ${sale.emp_designation || "-"}`, `EMP No: ${sale.emp_no || "-"}  EPF No: ${sale.emp_epf || "-"}`] : []), `Tender date: ${sale.tender_dates || "-"}`].forEach((l) => { d.text(l, 14, y); y += 6; });
    y += 4; d.setFont(undefined, "bold");
    d.text("Item No", 14, y); d.text("Description", 45, y); d.text("Qty", 135, y); d.text("Amount (Rs.)", 196, y, { align: "right" }); d.setFont(undefined, "normal"); y += 6;
    items.forEach((i) => {
      d.text(String(i.item_no), 14, y); d.text(String(i.description || "").slice(0, 55), 45, y);
      d.text(String(i.quantity ?? ""), 135, y); d.text(fmt(i.amount), 196, y, { align: "right" }); y += 6;
    });
    y += 4; d.setFont(undefined, "bold"); d.text(`Total: Rs. ${fmt(sale.total)}`, 196, y, { align: "right" });
    d.save(`${sale.receipt_no}.pdf`);
  }
  return (
    <div className="no-print flex gap-2">
      <button className="btn btn-primary" onClick={() => window.print()}>Print receipt</button>
      <button className="btn bg-white shadow-sm" onClick={pdf}>Download PDF</button>
    </div>
  );
}
