import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";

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
    // Owner (logged-in) or same-browser sender can always view without claiming the slot
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const isSender = request.headers.get("x-sender") === "1";

    if ((user && user.id === media.user_id) || isSender) {
      // Fall through to signed URL generation below
    } else {
    const incomingViewerToken = request.headers.get("x-viewer-token");

    if (media.viewed_at === null) {
      // First visit — claim it by generating a viewer token
      const newViewerToken = crypto.randomUUID();

      await service
        .from("media")
        .update({ viewed_at: new Date().toISOString(), viewer_token: newViewerToken })
        .eq("id", media.id);

      // Generate signed URL and return with the new viewer token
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
        viewer_token: newViewerToken,
        view_once_seconds: media.view_once_seconds ?? null,
      });
    }

    // Already claimed — check if this is the same recipient
    if (incomingViewerToken !== media.viewer_token) {
      return NextResponse.json(
        { error: "This link has already been claimed by someone else" },
        { status: 410 }
      );
    }
    } // end non-owner block
  }

  // Open access OR verified single recipient — generate signed URL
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
