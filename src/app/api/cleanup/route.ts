import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const maxDuration = 60;

const BATCH_SIZE = 50;

function err(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  // Verify the request comes from Vercel Cron or an authorized caller
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error("[cleanup] CRON_SECRET env var is not set");
    return err("Server misconfiguration", 500);
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    return err("Unauthorized", 401);
  }

  const service = createServiceClient();
  const now = new Date().toISOString();

  let totalDeleted = 0;
  let storageErrors = 0;
  let dbErrors = 0;

  // Process in batches to avoid memory/timeout issues
  // eslint-disable-next-line no-constant-condition
  while (true) {
    // Find expired, non-deleted records that still have a storage path
    const { data: batch, error: fetchError } = await service
      .from("media")
      .select("id, storage_path")
      .lt("expires_at", now)
      .is("deleted_at", null)
      .not("storage_path", "is", null)
      .limit(BATCH_SIZE);

    if (fetchError) {
      console.error("[cleanup] Failed to fetch batch:", fetchError.message);
      dbErrors++;
      break;
    }

    if (!batch || batch.length === 0) break;

    for (const record of batch) {
      // 1. Remove from storage first
      const { error: storageError } = await service.storage
        .from("media")
        .remove([record.storage_path]);

      if (storageError) {
        // Log but continue — storage object may already be gone
        console.error(`[cleanup] Storage removal failed for id=${record.id}`);
        storageErrors++;
      }

      // 2. Soft-delete the DB record regardless of storage outcome.
      //    Idempotent: .is("deleted_at", null) prevents double-processing.
      const { error: dbError } = await service
        .from("media")
        .update({ deleted_at: now })
        .eq("id", record.id)
        .is("deleted_at", null);

      if (dbError) {
        console.error(`[cleanup] DB update failed for id=${record.id}`);
        dbErrors++;
      } else {
        totalDeleted++;
      }
    }

    if (batch.length < BATCH_SIZE) break;
  }

  console.log(`[cleanup] deleted=${totalDeleted} storageErrors=${storageErrors} dbErrors=${dbErrors}`);

  return NextResponse.json({ deleted: totalDeleted, storageErrors, dbErrors });
}
