import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import UsersTable from "@/components/UsersTable";

export const dynamic = "force-dynamic";

export default async function Users() {
  const s = await getSession();
  if (s?.role !== "admin") redirect("/dashboard");
  const { rows } = await (await getDb()).execute("SELECT id, username, name, role, status FROM users ORDER BY (status='pending') DESC, id");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Users</h1>
      <UsersTable me={Number(s.uid)} users={rows.map((r) => ({ id: Number(r.id), username: r.username, name: r.name, role: r.role, status: r.status }))} />
    </div>
  );
}
