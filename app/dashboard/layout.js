import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import LogoutButton from "@/components/LogoutButton";

export default async function DashboardLayout({ children }) {
  const s = await getSession();
  if (!s) redirect("/login");
  let pending = 0;
  if (s.role === "admin") pending = Number((await (await getDb()).execute("SELECT COUNT(*) n FROM users WHERE status='pending'")).rows[0].n);
  const links = [
    ["/dashboard", "Dashboard"], ["/dashboard/stock/motor", "Motor stock"], ["/dashboard/stock/non_motor", "Non-motor stock"],
    ["/dashboard/sale/motor", "Sell motor"], ["/dashboard/sale/non_motor", "Sell non-motor"], ["/dashboard/receipts", "Receipts"],
    ...(s.role === "admin" ? [["/dashboard/upload", "Upload stock"], ["/dashboard/users", pending ? `Users (${pending} waiting)` : "Users"]] : []),
  ];
  return (
    <div className="min-h-screen md:flex">
      <aside className="no-print bg-navy text-white md:w-60 md:shrink-0">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <div><div className="font-bold">Ceylinco General</div><div className="text-xs text-sky-200">Salvage Sale Portal</div></div>
          <div className="text-right text-xs md:mt-4 md:text-left"><div className="font-semibold">{s.name}</div><div className="mb-1 capitalize text-sky-200">{s.role}</div><LogoutButton /></div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1">
          {links.map(([href, label]) => <Link key={href} href={href} className="block whitespace-nowrap rounded-md px-3 py-2 text-sm hover:bg-white/10">{label}</Link>)}
          <span className="block whitespace-nowrap px-3 py-2 text-sm text-sky-300/60">Reports are coming next</span>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
