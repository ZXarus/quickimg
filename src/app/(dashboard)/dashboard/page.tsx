import { createClient } from "@/lib/supabase/server";
import { DashboardClient } from "@/components/shared/dashboard-client";

export const metadata = { title: "Dashboard — QuickImg" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Fetch user's media if logged in
  let media: Array<{
    id: string;
    type: string;
    original_name: string;
    file_size: number;
    share_token: string;
    expires_at: string;
    deleted_at: string | null;
    allow_download: boolean;
    single_recipient: boolean;
    viewed_at: string | null;
    created_at: string;
  }> = [];

  if (user) {
    const { data } = await supabase
      .from("media")
      .select("id, type, original_name, file_size, share_token, expires_at, deleted_at, allow_download, single_recipient, viewed_at, created_at")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(50);
    media = data ?? [];
  }

  return <DashboardClient user={user} media={media} />;
}
