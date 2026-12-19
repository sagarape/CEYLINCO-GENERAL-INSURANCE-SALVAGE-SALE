import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getSetting } from "@/lib/db";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const s = await getSession();
  if (s?.role !== "admin") redirect("/dashboard");
  return (<div className="space-y-4"><h1 className="text-2xl font-bold">Settings</h1><SettingsForm initial={(await getSetting("allow_duplicate_override", "0")) === "1"} /></div>);
}
