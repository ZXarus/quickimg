"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { UploadZone } from "@/components/media/upload-zone";
import { AuthModal } from "@/components/auth/auth-modal";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { formatBytes } from "@/lib/media/limits";
import { Shield, Clock, Copy, Trash2, Check, LogOut, UserCircle, LayoutDashboard, Eye, Zap, ArrowRight, ImageIcon, Music, Video, FileArchive, AlertTriangle } from "lucide-react";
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
  const urgent = diff < 3600000 * 2; // less than 2h
  const label = h > 24 ? `${Math.floor(h / 24)}d remaining` : h > 0 ? `${h}h ${m}m remaining` : `${m}m remaining`;
  return (
    <span className={cn("flex items-center gap-1 text-xs", urgent ? "text-orange-500" : "text-gray-400")}>
      {urgent && <AlertTriangle className="h-3 w-3" />}
      <Clock className="h-3 w-3" />
      {label}
    </span>
  );
}

function CopyButton({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  const [fullUrl, setFullUrl] = useState<string | null>(null);

  useEffect(() => {
    setFullUrl(localStorage.getItem(`shareurl_${token}`));
  }, [token]);

  if (!fullUrl) {
    return (
      <span className="text-xs text-gray-300" title="Full link unavailable — key only exists in the browser where you uploaded">
        Link key unavailable
      </span>
    );
  }

  const copy = () => {
    navigator.clipboard.writeText(fullUrl);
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
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <div className="grid gap-6 sm:gap-8 lg:grid-cols-2">

        {/* Left — Upload zone */}
        <div>
          <h1 className="mb-1 text-xl font-bold text-gray-900 sm:text-2xl">
            {user ? `Welcome back` : "Share media privately"}
          </h1>
          <p className="mb-4 text-sm text-gray-500">
            {user
              ? "Upload a file, set an expiry, and share the link."
              : "No account needed. Sign up to manage and track your shares."}
          </p>
          <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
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
            <div className="relative overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-600 to-blue-700 p-6 sm:p-8 shadow-lg shadow-blue-200">
              <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
              <div className="relative">
                <div className="mb-1 flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
                    <Shield className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-widest text-blue-200">Free · No credit card</span>
                </div>
                <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">Unlock your dashboard</h2>
                <p className="mt-1 text-sm text-blue-100">
                  One free account gives you full control over everything you share.
                </p>
                <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    { icon: LayoutDashboard, label: "Manage all uploads" },
                    { icon: Trash2,          label: "Delete before expiry" },
                    { icon: Eye,             label: "See if links were viewed" },
                    { icon: Zap,             label: "Instant upload history" },
                  ].map(({ icon: Icon, label }) => (
                    <li key={label} className="flex items-center gap-2 text-sm text-blue-100">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                      {label}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-col gap-2">
                  <Button
                    className="w-full gap-2 bg-white text-blue-600 hover:bg-blue-50 font-semibold shadow-md"
                    onClick={() => openAuth("signup")}
                  >
                    Create free account <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full text-blue-100 hover:bg-white/10 hover:text-white"
                    onClick={() => openAuth("login")}
                  >
                    Already have an account? Sign in
                  </Button>
                </div>
              </div>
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
                    const expired = new Date(item.expires_at).getTime() < Date.now();
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          "rounded-xl border bg-white p-4 shadow-sm",
                          expired ? "border-gray-100 opacity-60" : "border-gray-200"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50 border border-gray-100">
                              <MediaIcon type={item.type} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-gray-800">{item.original_name}</p>
                              <p className="mt-0.5 text-xs text-gray-400">{formatBytes(item.file_size)} · {item.type}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-3">
                                <ExpiryBadge expiresAt={item.expires_at} />
                                {!expired && <CopyButton token={item.share_token} />}
                                {item.single_recipient && (
                                  <span className={cn("text-xs", item.viewed_at ? "text-orange-500" : "text-gray-400")}>
                                    {item.viewed_at ? "· Claimed" : "· Unclaimed"}
                                  </span>
                                )}
                              </div>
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
