import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const webpush = require("web-push") as typeof import("web-push");

export const runtime = "nodejs";

if (process.env.VAPID_MAILTO && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    process.env.VAPID_MAILTO,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

async function sendPushNotification(service: ReturnType<typeof createServiceClient>, shareToken: string, originalName: string) {
  const { data: sub } = await service
    .from("push_subscriptions")
    .select("subscription")
    .eq("share_token", shareToken)
    .single();

  if (!sub) return;

  webpush.sendNotification(
    sub.subscription as Parameters<typeof webpush.sendNotification>[0],
    JSON.stringify({
      title: "Your file was viewed 👁",
      body: `Someone opened "${originalName}"`,
      token: shareToken,
    })
  ).catch(() => {});
}

// Sender delete — works for both guests and logged-in users
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const isSender = request.headers.get("x-sender") === "1";
  if (!isSender) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const service = createServiceClient();

  const { data: media } = await service
    .from("media")
    .select("id, storage_path, deleted_at")
    .eq("share_token", token)
    .single();

  if (!media || media.deleted_at) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await service.from("media").update({ deleted_at: new Date().toISOString() }).eq("id", media.id);
  await service.storage.from("media").remove([media.storage_path]);

  return NextResponse.json({ success: true });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const service = createServiceClient();

  const { data: media, error } = await service
    .from("media")
    .select("id, user_id, type, storage_path, expires_at, deleted_at, allow_download, original_name, mime_type, single_recipient, viewed_at, viewer_token, view_once_seconds")
    .eq("share_token", token)
    .single();

  if (error || !media) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (media.deleted_at) {
    return NextResponse.json({ error: "This media has been deleted" }, { status: 410 });
  }

  if (new Date(media.expires_at) < new Date()) {
    return NextResponse.json({ error: "This link has expired" }, { status: 410 });
  }

  // Single recipient logic
  if (media.single_recipient) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const isSender = request.headers.get("x-sender") === "1";
    const isOwner = user && user.id === media.user_id;

    if (!isOwner && !isSender) {
      const incomingViewerToken = request.headers.get("x-viewer-token");

      if (media.viewed_at === null) {
        const newViewerToken = crypto.randomUUID();
        await service.from("media").update({ viewed_at: new Date().toISOString(), viewer_token: newViewerToken }).eq("id", media.id);
        sendPushNotification(service, token, media.original_name);
        const { data: signed, error: signedError } = await service.storage.from("media").createSignedUrl(media.storage_path, 3600);
        if (signedError || !signed) return NextResponse.json({ error: "Failed to generate access URL" }, { status: 500 });
        return NextResponse.json({
          type: media.type, url: signed.signedUrl, allow_download: media.allow_download,
          original_name: media.original_name, mime_type: media.mime_type,
          expires_at: media.expires_at, viewer_token: newViewerToken,
          view_once_seconds: media.view_once_seconds ?? null,
        });
      }

      if (incomingViewerToken !== media.viewer_token) {
        return NextResponse.json({ error: "This link has already been claimed by someone else" }, { status: 410 });
      }
    }
  }

  // Open access — fire push once on first open
  if (media.viewed_at === null) {
    await service.from("media").update({ viewed_at: new Date().toISOString() }).eq("id", media.id);
    sendPushNotification(service, token, media.original_name);
  }

  const { data: signed, error: signedError } = await service.storage
    .from("media")
    .createSignedUrl(media.storage_path, 3600);

  if (signedError || !signed) {
    return NextResponse.json({ error: "Failed to generate access URL" }, { status: 500 });
  }

  return NextResponse.json({
    type: media.type,
    url: signed.signedUrl,
    allow_download: media.allow_download,
    original_name: media.original_name,
    mime_type: media.mime_type,
    expires_at: media.expires_at,
    view_once_seconds: media.view_once_seconds ?? null,
  });
}
