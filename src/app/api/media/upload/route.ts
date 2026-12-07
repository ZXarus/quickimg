import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { uploadSchema } from "@/lib/validations/media";
import { hashFile } from "@/lib/crypto/hash";
import { getExpiresAt } from "@/lib/media/expiry";
import { getMediaType } from "@/lib/media/limits";
import { ACCEPTED_IMAGE_TYPES, ACCEPTED_VIDEO_TYPES, ACCEPTED_ZIP_TYPES, MAX_IMAGE_SIZE_MB, MAX_AUDIO_SIZE_MB, MAX_VIDEO_SIZE_MB, MAX_ZIP_SIZE_MB } from "@/types/media";
import { createHash } from "crypto";

export const runtime = "nodejs";
export const maxDuration = 30;

// In-memory rate limiter: 10 uploads per IP per 10 minutes
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const ipMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipMap.get(ip);
  if (!entry || now > entry.resetAt) {
    ipMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_LIMIT) return true;
  entry.count++;
  return false;
}

function err(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]!.trim();
  if (isRateLimited(ip)) return err("Too many uploads. Try again later.", 429);
  // 1. Parse form data
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return err("Invalid form data", 400);
  }

  const file = formData.get("file");
  const expiry = formData.get("expiry");
  const allowDownload = formData.get("allowDownload") !== "false";
  const singleRecipient = formData.get("singleRecipient") === "true";
  const viewOnceSecs = formData.get("viewOnceSecs");
  let viewOnceSeconds: number | null = null;
  if (viewOnceSecs !== null) {
    if (
      typeof viewOnceSecs !== "string" ||
      !["10", "30", "60"].includes(viewOnceSecs)
    ) {
      return err("Invalid view-once duration", 400);
    }
    viewOnceSeconds = Number(viewOnceSecs);
  }
  const rawNotifyUrl = formData.get("notifyUrl");
  // notifyUrl removed — push notifications handled client-side via Web Push
  const originalMime = formData.get("mimeType");

  if (!(file instanceof File)) return err("No file provided", 400);
  if (typeof expiry !== "string") return err("No expiry provided", 400);

  // Use the declared MIME type for validation (file is encrypted blob)
  const mimeType = typeof originalMime === "string" ? originalMime : file.type;

  // 2. Validate with Zod
  const parsed = uploadSchema.safeParse({
    expiry,
    mimeType,
    fileSize: file.size,
  });

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid input";
    return err(message, 400);
  }

  // 3. Enforce per-type size limits (against declared original MIME)
  const isImage = ACCEPTED_IMAGE_TYPES.includes(mimeType);
  const isVideo = ACCEPTED_VIDEO_TYPES.includes(mimeType);
  const isZip   = ACCEPTED_ZIP_TYPES.includes(mimeType);
  const maxMb = isImage ? MAX_IMAGE_SIZE_MB : isVideo ? MAX_VIDEO_SIZE_MB : isZip ? MAX_ZIP_SIZE_MB : MAX_AUDIO_SIZE_MB;
  const maxBytes = maxMb * 1024 * 1024;
  // Encrypted blob is slightly larger than original — allow 1KB overhead
  if (file.size > maxBytes + 1024) {
    return err(`File too large. Max ${maxMb}MB`, 400);
  }

  // 4. Read buffer + compute hash
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileHash = hashFile(buffer);

  // 5. Get session (optional — guests allowed)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Service role client — bypasses RLS for both storage and DB
  const service = createServiceClient();

  // 6. Build storage path
  // Guest uploads go under "guest/" folder — service role bypasses storage RLS
  const mediaId = crypto.randomUUID();
  // 18 random bytes → 24 base64url chars = 144 bits of entropy
  const shareToken = Buffer.from(crypto.getRandomValues(new Uint8Array(18))).toString("base64url");
  // Sender secret: 32 random bytes returned to uploader once, stored as SHA-256 hash
  const senderSecretBytes = crypto.getRandomValues(new Uint8Array(32));
  const senderSecret = Buffer.from(senderSecretBytes).toString("base64url");
  const senderSecretHash = createHash("sha256").update(senderSecret).digest("hex");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const folder = user ? user.id : "guest";
  const storagePath = `${folder}/${mediaId}/${safeName}`;

  // 7. Upload to Supabase Storage via service role (bypasses RLS)
  const { error: storageError } = await service.storage
    .from("media")
    .upload(storagePath, buffer, {
      contentType: "application/octet-stream",
      upsert: false,
    });

  if (storageError) {
    console.error("[upload] Storage error:", JSON.stringify(storageError));
    return err(`Failed to upload file: ${storageError.message}`, 500);
  }

  // 8. Insert media record via service role (bypasses RLS)
  const expiresAt = getExpiresAt(parsed.data.expiry);
  const mediaType = getMediaType({ type: mimeType } as File);

  const { data: media, error: dbError } = await service
    .from("media")
    .insert({
      id: mediaId,
      share_token: shareToken,
      user_id: user?.id ?? null,
      type: mediaType,
      original_name: file.name,
      file_size: file.size,
      mime_type: mimeType,
      storage_path: storagePath,
      file_hash: fileHash,
      expires_at: expiresAt.toISOString(),
      allow_download: allowDownload,
      single_recipient: singleRecipient,
      view_once_seconds: viewOnceSeconds,
      sender_secret_hash: senderSecretHash,
    })
    .select("share_token")
    .single();

  if (dbError || !media) {
    // Rollback storage upload
    await service.storage.from("media").remove([storagePath]);
    console.error("[upload] DB error:", JSON.stringify(dbError));
    return err(`Failed to save media record: ${dbError?.message ?? "unknown"}`, 500);
  }

  return NextResponse.json({ token: media.share_token, senderSecret }, { status: 201 });
}
