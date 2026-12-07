import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { formatBytes } from "@/lib/media/limits";
import { Clock, Copy, Trash2, Check, ImageIcon, Music, Video, FileArchive, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { HistoryActions } from "./history-actions";

export const metadata = { title: "History — QuickImg" };

function MediaIcon({ type }: { type: string }) {
  if (type === "image") return <ImageIcon className="h-5 w-5 text-blue-400" />;
  if (type === "video") return <Video className="h-5 w-5 text-purple-400" />;
  if (type === "audio") return <Music className="h-5 w-5 text-green-400" />;
  return <FileArchive className="h-5 w-5 text-orange-400" />;
}

function ExpiryBadge({ expiresAt }: { expiresAt: string }) {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return <span className="text-xs text-red-400 font-medium">Expired</span>;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const urgent = diff < 3600000 * 2;
  const label = h > 24 ? `${Math.floor(h / 24)}d remaining` : h > 0 ? `${h}h ${m}m remaining` : `${m}m remaining`;
  return (
    <span className={cn("flex items-center gap-1 text-xs", urgent ? "text-orange-500" : "text-gray-400")}>
      {urgent && <AlertTriangle className="h-3 w-3" />}
      <Clock className="h-3 w-3" />
      {label}
    </span>
  );
}

export default async function HistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: media } = await supabase
    .from("media")
    .select("id, type, original_name, file_size, share_token, expires_at, allow_download, single_recipient, viewed_at, created_at")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);

  const items = media ?? [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Upload history</h1>
          <p className="text-sm text-gray-500">{items.length} file{items.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">← Dashboard</Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-16 text-center">
          <p className="text-sm text-gray-400">No uploads yet.</p>
          <Link href="/dashboard" className="mt-2 inline-block text-sm text-blue-600 hover:underline">Upload something →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const expired = new Date(item.expires_at).getTime() < Date.now();
            return (
              <div key={item.id} className={cn("rounded-xl border bg-white p-4 shadow-sm flex items-center gap-4", expired ? "opacity-60 border-gray-100" : "border-gray-200")}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50 border border-gray-100">
                  <MediaIcon type={item.type} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-800">{item.original_name}</p>
                  <p className="text-xs text-gray-400">{formatBytes(item.file_size)} · {item.type} · {new Date(item.created_at).toLocaleDateString()}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <ExpiryBadge expiresAt={item.expires_at} />
                    {item.single_recipient && (
                      <span className={cn("text-xs", item.viewed_at ? "text-orange-500" : "text-gray-400")}>
                        {item.viewed_at ? "· Claimed" : "· Unclaimed"}
                      </span>
                    )}
                  </div>
                </div>
                <HistoryActions id={item.id} token={item.share_token} expired={expired} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
