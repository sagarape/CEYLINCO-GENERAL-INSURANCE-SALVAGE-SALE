"use client";
// Small inline notification used by forms/tables
export default function Toast({ t }) {
  if (!t) return null;
  return <div role="status" className={`rounded-md border px-4 py-3 text-sm ${t.ok ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-red-300 bg-red-50 text-red-900"}`}>{t.msg}</div>;
}
