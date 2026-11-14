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
    .select("id, storage_path, user_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!media) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Soft delete — makes link immediately inaccessible
  await service
    .from("media")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  // Remove from storage
  await service.storage.from("media").remove([media.storage_path]);

  return NextResponse.json({ success: true });
}
