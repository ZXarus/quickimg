import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = createServiceClient();

  // Verify ownership
  const { data: media } = await service
    .from("media")
    .select("id, storage_path, user_id, deleted_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!media) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Already deleted — idempotent success
  if (media.deleted_at) {
    return NextResponse.json({ success: true });
  }

  // 1. Soft-delete first — makes link immediately inaccessible
  //    even if storage removal fails below
  const { error: dbError } = await service
    .from("media")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (dbError) {
    console.error(`[delete] DB soft-delete failed for id=${id}`);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }

  // 2. Remove from storage — failure is logged but does not fail the request.
  //    The cleanup cron will not re-process this record since deleted_at is set,
  //    so a storage orphan is possible. Acceptable tradeoff vs. leaving the link live.
  const { error: storageError } = await service.storage
    .from("media")
    .remove([media.storage_path]);

  if (storageError) {
    console.error(`[delete] Storage removal failed for id=${id} — orphaned object may remain`);
  }

  return NextResponse.json({ success: true });
}
