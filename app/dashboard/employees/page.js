import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import EmployeeUpload from "@/components/EmployeeUpload";

export const dynamic = "force-dynamic";

export default async function Employees({ searchParams }) {
  const s = await getSession();
  if (s?.role !== "admin") redirect("/dashboard");
  const db = await getDb(), q = String(searchParams.q || "").trim(), like = `%${q}%`;
  const total = Number((await db.execute("SELECT COUNT(*) n FROM employees")).rows[0].n);
  const { rows } = await db.execute({ sql: `SELECT * FROM employees ${q ? "WHERE emp_id LIKE ? OR name LIKE ? OR department LIKE ? OR emp_no LIKE ?" : ""} ORDER BY name LIMIT 100`, args: q ? [like, like, like, like] : [] });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Employees <span className="text-base font-normal text-slate-500">· {total} in the list</span></h1>
      <p className="text-sm text-slate-600">Columns: EPF No., EMP_ID, EMP No., Employee Name, Branch/ Department, Designation, Date of Joined, Permanent / Contract. A new upload only adds EMP_IDs that are not already in the list; existing employees are not changed. On a non-motor sale, typing the EMP_ID fills in the employee details. An ID that is not in the list can still be used.</p>
      <EmployeeUpload />
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search EMP_ID, name, department" className="input max-w-sm" /><button className="btn btn-primary">Search</button></form>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm"><table className="w-full text-left text-sm">
        <thead className="bg-gradient-to-r from-navy to-steel text-white"><tr>{["EMP_ID", "Name", "Department", "Designation", "EMP No", "EPF No", "Joined", "Type"].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2">{h}</th>)}</tr></thead>
        <tbody>{rows.map((e) => <tr key={e.emp_id} className="border-t border-slate-100">
          <td className="px-3 py-2 font-semibold">{e.emp_id}</td><td>{e.name}</td><td>{e.department}</td><td>{e.designation}</td><td>{e.emp_no}</td><td>{e.epf_no}</td><td>{e.joined}</td><td>{e.emp_type}</td></tr>)}</tbody></table></div>
      {total > 100 && !q && <p className="text-xs text-slate-500">Showing the first 100. Use search to find others.</p>}
    </div>
  );
}
