"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Toast from "@/components/Toast";

const TONE = { active: "bg-emerald-100 text-emerald-800", pending: "bg-amber-100 text-amber-900", rejected: "bg-red-100 text-red-800", disabled: "bg-slate-200" };

export default function UsersTable({ users, me }) {
  const router = useRouter(), [toast, setToast] = useState(null);
  async function act(u, action, password) {
    const r = await fetch(`/api/users/${u.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, password }) });
    const j = await r.json();
    setToast(r.ok ? { ok: true, msg: `Updated ${u.username}` } : { ok: false, msg: j.error });
    if (r.ok) router.refresh();
  }
  const reset = (u) => { const p = prompt(`New password for ${u.username} (8+ characters)`); if (p) act(u, "reset", p); };
  const B = ({ u, a, label, cls = "text-steel" }) => <button className={`mr-3 hover:underline ${cls}`} onClick={() => act(u, a)}>{label}</button>;
  return (
    <div className="space-y-3">
      <Toast t={toast} />
      <div className="overflow-x-auto rounded-lg bg-white shadow-sm"><table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600"><tr><th className="px-3 py-2">Username</th><th>Name</th><th>Role</th><th>Status</th><th /></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id} className="border-t border-slate-100">
            <td className="px-3 py-2 font-semibold">{u.username}</td><td>{u.name}</td><td className="capitalize">{u.role}</td>
            <td><span className={`rounded-full px-2 py-0.5 text-xs ${TONE[u.status]}`}>{u.status}</span></td>
            <td className="whitespace-nowrap px-3 py-2 text-right">{u.id !== me && <>
              {u.status === "pending" && <><B u={u} a="approve" label="Approve" /><B u={u} a="reject" label="Reject" cls="text-red-700" /></>}
              {u.status === "active" && <B u={u} a="disable" label="Disable" cls="text-red-700" />}
              {(u.status === "disabled" || u.status === "rejected") && <B u={u} a="enable" label="Enable" />}
              <button className="text-steel hover:underline" onClick={() => reset(u)}>Reset password</button></>}</td>
          </tr>))}</tbody></table></div>
    </div>
  );
}
