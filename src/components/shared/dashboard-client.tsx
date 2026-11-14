"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { UploadZone } from "@/components/media/upload-zone";
import { AuthModal } from "@/components/auth/auth-modal";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { formatBytes } from "@/lib/media/limits";
import { Shield, Clock, Copy, Trash2, Check, LogOut, UserCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface MediaItem {
  id: string;
  type: string;
  original_name: string;
  file_size: number;
  share_token: string;
  expires_at: string;
  deleted_at: string | null;
  allow_download: boolean;
  single_recipient: boolean;
  viewed_at: string | null;
  created_at: string;
}

interface DashboardClientProps {
  user: User | null;
  media: MediaItem[];
}

function formatExpiry(expiresAt: string): { label: string; expired: boolean } {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return { label: "Expired", expired: true };
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 24) return { label: `${Math.floor(h / 24)}d remaining`, expired: false };
  if (h > 0) return { label: `${h}h ${m}m remaining`, expired: false };
  return { label: `${m}m remaining`, expired: false };
}

function CopyButton({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(`${window.location.origin}/share/${token}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

export function DashboardClient({ user, media }: DashboardClientProps) {
  const router = useRouter();
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "signup">("signup");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const openAuth = (tab: "login" | "signup") => {
    setAuthTab(tab);
    setAuthOpen(true);
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await fetch(`/api/media/${id}`, { method: "DELETE" });
    router.refresh();
    setDeletingId(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="grid gap-8 lg:grid-cols-2">

        {/* Left — Upload zone */}
        <div>
          <h1 className="mb-2 text-2xl font-bold text-gray-900">
            {user ? `Welcome back` : "Share media privately"}
          </h1>
          <p className="mb-6 text-sm text-gray-500">
            {user
              ? "Upload a file, set an expiry, and share the link."
              : "No account needed. Sign up to manage and track your shares."}
          </p>
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <UploadZone />
          </div>
          {!user && (
            <p className="mt-3 text-center text-xs text-gray-400">
              Already have an account?{" "}
              <button onClick={() => openAuth("login")} className="text-blue-600 hover:underline">
                Sign in
              </button>{" "}to manage your uploads.
            </p>
          )}
        </div>

        {/* Right — Auth panel (guest) or Media list (logged in) */}
        <div>
          {!user ? (
            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
                <Shield className="h-7 w-7 text-blue-600" />
              </div>
              <h2 className="mb-2 text-lg font-bold text-gray-900">Track your shares</h2>
              <p className="mb-6 text-sm text-gray-500">
                Create a free account to manage your uploads, see who viewed them, and delete them anytime.
              </p>
              <div className="flex flex-col gap-3">
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => openAuth("signup")}
                >
                  Create free account
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => openAuth("login")}
                >
                  Sign in
                </Button>
              </div>
              <ul className="mt-6 space-y-2 text-left">
                {[
                  "View and manage all your uploads",
                  "Delete shares before they expire",
                  "See if single-recipient links were claimed",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                    <Check className="h-4 w-4 shrink-0 text-blue-500" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div>
              {/* User header */}
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCircle className="h-5 w-5 text-gray-400" />
                  <span className="text-sm text-gray-600 truncate max-w-[200px]">{user.email}</span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>

              {/* Media list */}
              {media.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-10 text-center">
                  <p className="text-sm text-gray-400">No uploads yet. Share something!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {media.map((item) => {
                    const expiry = formatExpiry(item.expires_at);
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "rounded-xl border bg-white p-4 shadow-sm",
                          expiry.expired ? "border-gray-100 opacity-60" : "border-gray-200"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-800">
                              {item.original_name}
                            </p>
                            <p className="mt-0.5 text-xs text-gray-400">
                              {formatBytes(item.file_size)} · {item.type}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                              <div className={cn(
                                "flex items-center gap-1 text-xs",
                                expiry.expired ? "text-red-400" : "text-gray-400"
                              )}>
                                <Clock className="h-3 w-3" />
                                {expiry.label}
                              </div>
                              {!expiry.expired && <CopyButton token={item.share_token} />}
                              {item.single_recipient && (
                                <span className={cn(
                                  "text-xs",
                                  item.viewed_at ? "text-orange-500" : "text-gray-400"
                                )}>
                                  {item.viewed_at ? "· Claimed" : "· Unclaimed"}
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            className="shrink-0 text-gray-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <AuthModal open={authOpen} onOpenChange={setAuthOpen} defaultTab={authTab} />
    </div>
  );
}
