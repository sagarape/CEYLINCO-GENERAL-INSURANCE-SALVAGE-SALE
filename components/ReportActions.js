"use client";
// Excel link, Print and PDF for the report on screen
export default function ReportActions({ title, sub, columns, rows, excelHref }) {
  async function pdf() {
    const { jsPDF } = await import("jspdf");
    const d = new jsPDF({ orientation: "landscape" }), cw = 277 / columns.length, max = Math.floor(cw / 1.5);
    let y = 15; d.setFontSize(14).text(title, 10, y); y += 6; d.setFontSize(9).text(sub, 10, y); y += 8; d.setFontSize(7);
    const head = () => { d.setFont(undefined, "bold"); columns.forEach((c, i) => d.text(String(c).slice(0, max), 10 + i * cw, y)); d.setFont(undefined, "normal"); y += 5; };
    head();
    rows.forEach((r) => { if (y > 195) { d.addPage(); y = 15; head(); } r.forEach((v, i) => d.text(String(v ?? "").slice(0, max), 10 + i * cw, y)); y += 5; });
    d.save(`${title}.pdf`);
  }
  return (
    <div className="no-print flex flex-wrap gap-2">
      <a className="btn btn-primary" href={excelHref}>Download Excel</a>
      <button className="btn bg-white shadow-sm" onClick={pdf}>Download PDF</button>
      <button className="btn bg-white shadow-sm" onClick={() => window.print()}>Print</button>
    </div>
  );
}
