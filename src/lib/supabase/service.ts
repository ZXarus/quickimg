import { createClient } from "@supabase/supabase-js";

// Service role client — server-side only, never expose to client
// Bypasses RLS — use only in trusted API routes
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
