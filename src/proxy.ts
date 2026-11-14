import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    // api/media/upload is excluded: the proxy buffers request bodies (1MB default),
    // which would truncate large uploads. The route refreshes the session itself.
    "/((?!_next/static|_next/image|favicon.ico|api/media/upload|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
