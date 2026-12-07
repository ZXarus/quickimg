import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { createHash, timingSafeEqual } from "crypto";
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

async function sendPushNotification(
  service: ReturnType<typeof createServiceClient>,
  shareToken: string,
  originalName: string
) {
  const { data: sub } = await service
    .from("push_subscriptions")
    .select("subscription")
    .eq("share_token", shareToken)
    .single();

  if (!sub) return;

  webpush
    .sendNotification(
      sub.subscription as Parameters<typeof webpush.sendNotification>[0],
      JSON.stringify({
        title: "Your file was viewed 👁",
        // Do not include the filename or token in the notification payload
        body: "Someone opened your shared file.",
      })
    )
    .catch(() => {});
}

// Secure sender deletion — requires the senderSecret issued at upload time
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  // Try authenticated owner first
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const service = createServiceClient();

  const { data: media } = await service
    .from("media")
    .select("id, storage_path, deleted_at, user_id, sender_secret_hash")
    .eq("share_token", token)
    .single();

  if (!media || media.deleted_at) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Authenticated owner path
  if (user && user.id === media.user_id) {
    await service.from("media").update({ deleted_at: new Date().toISOString() }).eq("id", media.id);
    await service.storage.from("media").remove([media.storage_path]);
    return NextResponse.json({ success: true });
  }

  // Guest / cross-device path — verify sender secret
  const providedSecret = request.headers.get("x-sender-secret");
  if (!providedSecret || !media.sender_secret_hash) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const providedHash = hashSecret(providedSecret);
  if (!safeCompare(providedHash, media.sender_secret_hash)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
    .select("id, user_id, type, storage_path, expires_at, deleted_at, allow_download, original_name, mime_type, single_recipient, viewed_at, viewer_token, view_once_seconds, view_once_expires_at, sender_secret_hash")
    .eq("share_token", token)
    .single();

  if (error || !media) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (media.deleted_at) {
    return NextResponse.json({ error: "This media has been deleted" }, { status: 410 });
  }

  const now = new Date();
  const expiresAt = new Date(media.expires_at);
  if (expiresAt < now) {
    return NextResponse.json({ error: "This link has expired" }, { status: 410 });
  }

  // Remaining lifetime for the signed URL — never exceed the share expiry
  const remainingSecs = Math.max(1, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
  // Cap at 1 hour to limit exposure window
  const signedUrlTtl = Math.min(remainingSecs, 3600);

  // Verify sender identity (authenticated owner or valid sender secret)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isOwner = user && user.id === media.user_id;

  const providedSecret = request.headers.get("x-sender-secret");
  const isSender = isOwner || (
    !!providedSecret &&
    !!media.sender_secret_hash &&
    safeCompare(hashSecret(providedSecret), media.sender_secret_hash)
  );

  // View-once server enforcement: if the viewing window has expired, reject
  if (media.view_once_seconds && media.view_once_expires_at && !isSender) {
    if (new Date(media.view_once_expires_at) < now) {
      return NextResponse.json({ error: "This link has already been claimed by someone else" }, { status: 410 });
    }
  }

  // Single recipient logic — atomic claim via conditional update
  if (media.single_recipient && !isSender) {
    const incomingViewerToken = request.headers.get("x-viewer-token");

    if (media.viewed_at === null) {
      // Atomic claim: only update if viewed_at is still null
      const newViewerToken = crypto.randomUUID();
      const viewOnceExpiresAt = media.view_once_seconds
        ? new Date(now.getTime() + media.view_once_seconds * 1000).toISOString()
        : null;
      const { data: claimed } = await service
        .from("media")
        .update({
          viewed_at: now.toISOString(),
          viewer_token: newViewerToken,
          ...(viewOnceExpiresAt ? { view_once_expires_at: viewOnceExpiresAt } : {}),
        })
        .eq("id", media.id)
        .is("viewed_at", null)
        .select("id");

      if (!claimed || claimed.length === 0) {
        // Another request claimed it first
        return NextResponse.json({ error: "This link has already been claimed by someone else" }, { status: 410 });
      }

      sendPushNotification(service, token, media.original_name);
      const { data: signed, error: signedError } = await service.storage
        .from("media")
        .createSignedUrl(media.storage_path, signedUrlTtl);
      if (signedError || !signed) return NextResponse.json({ error: "Failed to generate access URL" }, { status: 500 });

      return NextResponse.json({
        type: media.type,
        url: signed.signedUrl,
        allow_download: media.allow_download,
        original_name: media.original_name,
        mime_type: media.mime_type,
        expires_at: media.expires_at,
        viewer_token: newViewerToken,
        view_once_seconds: media.view_once_seconds ?? null,
      });
    }

    if (incomingViewerToken !== media.viewer_token) {
      return NextResponse.json({ error: "This link has already been claimed by someone else" }, { status: 410 });
    }
  }

  // Open access — fire push once on first open, set view_once_expires_at if applicable
  if (media.viewed_at === null) {
    const viewOnceExpiresAt = media.view_once_seconds
      ? new Date(now.getTime() + media.view_once_seconds * 1000).toISOString()
      : null;
    await service
      .from("media")
      .update({
        viewed_at: now.toISOString(),
        ...(viewOnceExpiresAt ? { view_once_expires_at: viewOnceExpiresAt } : {}),
      })
      .eq("id", media.id);
    sendPushNotification(service, token, media.original_name);
  }

  const { data: signed, error: signedError } = await service.storage
    .from("media")
    .createSignedUrl(media.storage_path, signedUrlTtl);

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
