import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const { shareToken, subscription } = await request.json() as { shareToken: string; subscription: object };

  if (!shareToken || !subscription) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const service = createServiceClient();

  // Verify the share token exists and isn't expired/deleted
  const { data: media } = await service
    .from("media")
    .select("share_token, expires_at, deleted_at")
    .eq("share_token", shareToken)
    .single();

  if (!media || media.deleted_at || new Date(media.expires_at) < new Date()) {
    return NextResponse.json({ error: "Invalid share token" }, { status: 404 });
  }

  await service
    .from("push_subscriptions")
    .upsert({ share_token: shareToken, subscription }, { onConflict: "share_token" });

  return NextResponse.json({ ok: true });
}
