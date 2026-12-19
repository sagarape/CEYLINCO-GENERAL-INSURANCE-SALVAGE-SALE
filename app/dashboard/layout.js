import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import Sidebar from "@/components/Sidebar";

export default async function DashboardLayout({ children }) {
  const s = await getSession();
  if (!s) redirect("/login");
  const admin = s.role === "admin";
  const pending = admin ? Number((await (await getDb()).execute("SELECT COUNT(*) n FROM users WHERE status='pending'")).rows[0].n) : 0;
  const L = (href, label, icon, tint, badge) => ({ href, label, icon, tint, badge });
  const links = [
    L("/dashboard", "Dashboard", "📊", "bg-sky-100 text-sky-700"),
    L("/dashboard/stock/motor", "Motor stock", "🚗", "bg-blue-100 text-blue-700"),
    L("/dashboard/stock/non_motor", "Non-motor stock", "📦", "bg-violet-100 text-violet-700"),
    L("/dashboard/sale/motor", "Sell motor", "🛒", "bg-emerald-100 text-emerald-700"),
    L("/dashboard/sale/non_motor", "Sell non-motor", "🏷️", "bg-teal-100 text-teal-700"),
    L("/dashboard/receipts", "Receipts", "🧾", "bg-amber-100 text-amber-700"),
    L("/dashboard/analysis", "Analysis", "📉", "bg-cyan-100 text-cyan-700"),
    L("/dashboard/reports", "Reports", "📈", "bg-pink-100 text-pink-700"),
    ...(admin ? [L("/dashboard/upload", "Upload stock", "⬆️", "bg-orange-100 text-orange-700"), L("/dashboard/employees", "Employees", "🧑‍💼", "bg-lime-100 text-lime-700"), L("/dashboard/users", "Users", "👥", "bg-indigo-100 text-indigo-700", pending || null), L("/dashboard/settings", "Settings", "⚙️", "bg-slate-200 text-slate-700")] : []),
  ];
  return (
    <div className="min-h-screen md:flex">
      <Sidebar user={{ name: s.name, role: s.role }} links={links} />
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
