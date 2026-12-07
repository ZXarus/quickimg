import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SettingsClient } from "./settings-client";

export const metadata = { title: "Settings — QuickImg" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, plan, created_at")
    .eq("id", user.id)
    .single();

  return <SettingsClient email={profile?.email ?? user.email ?? ""} plan={profile?.plan ?? "free"} createdAt={profile?.created_at ?? ""} />;
}
