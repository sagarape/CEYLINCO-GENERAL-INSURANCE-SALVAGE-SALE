"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/LogoutButton";

export default function Sidebar({ user, links }) {
  const path = usePathname(), [open, setOpen] = useState(false);
  const active = (h) => (h === "/dashboard" ? path === h : path.startsWith(h === "/dashboard/receipts" ? "/dashboard/receipt" : h));
  return (
    <aside className="no-print z-20 bg-gradient-to-b from-[#0a1b4a] via-[#123a85] to-[#0d7a73] text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 md:px-5 md:py-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-lg font-extrabold text-navy shadow-lg">C</div>
          <div><div className="font-bold leading-tight">Ceylinco General</div><div className="text-xs text-sky-200">Salvage Sale Portal</div></div>
        </div>
        <button className="rounded-lg bg-white/15 px-3 py-2 text-sm md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      </div>
      <div className={`${open ? "block" : "hidden"} md:block`}>
        <div className="mx-4 mb-3 flex items-center gap-3 rounded-xl bg-white/10 p-3 backdrop-blur">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-pink-400 to-fuchsia-600 font-bold">{String(user.name).charAt(0)}</div>
          <div className="min-w-0 text-sm"><div className="truncate font-semibold">{user.name}</div><div className="text-xs capitalize text-sky-200">{user.role}</div></div>
        </div>
        <nav className="space-y-1 px-3 pb-3">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active(l.href) ? "bg-white font-semibold text-navy shadow-lg" : "hover:bg-white/10"}`}>
              <span className={`grid h-8 w-8 place-items-center rounded-lg text-base ${l.tint}`}>{l.icon}</span>{l.label}
              {l.badge ? <span className="ml-auto rounded-full bg-amber-400 px-2 text-xs font-bold text-navy">{l.badge}</span> : null}
            </Link>))}
        </nav>
        <div className="px-4 pb-5"><LogoutButton /><div className="mt-3 text-center text-[11px] text-sky-200/70">Version 5</div></div>
      </div>
    </aside>
  );
}
