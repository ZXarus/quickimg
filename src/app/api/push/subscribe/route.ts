import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { createHash, timingSafeEqual } from "crypto";
import { z } from "zod";

export const runtime = "nodejs";

function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

function safeCompare(a: string, b: string): boolean {
  try {
    const ab = Buffer.from(a, "hex");
    const bb = Buffer.from(b, "hex");
    if (ab.length !== bb.length) return false;
    return timingSafeEqual(ab, bb);
  } catch {
    return false;
  }
}

const subscriptionSchema = z.object({
  shareToken: z.string().min(1).max(128),
  subscription: z.object({
    endpoint: z.string().url(),
    keys: z.object({
      p256dh: z.string().min(1),
      auth: z.string().min(1),
    }),
  }),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { shareToken, subscription } = parsed.data;
  const service = createServiceClient();

  const { data: media } = await service
    .from("media")
    .select("share_token, expires_at, deleted_at, user_id, sender_secret_hash")
    .eq("share_token", shareToken)
    .single();

  if (!media || media.deleted_at || new Date(media.expires_at) < new Date()) {
    return NextResponse.json({ error: "Invalid share token" }, { status: 404 });
  }

  // Only the sender may register for push notifications
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isOwner = user && user.id === media.user_id;

  if (!isOwner) {
    const providedSecret = request.headers.get("x-sender-secret");
    if (!providedSecret || !media.sender_secret_hash) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!safeCompare(hashSecret(providedSecret), media.sender_secret_hash)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  await service
    .from("push_subscriptions")
    .upsert({ share_token: shareToken, subscription }, { onConflict: "share_token" });

  return NextResponse.json({ ok: true });
}
