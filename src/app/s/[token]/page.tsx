"use client";

import { use, useEffect, useRef, useState } from "react";
import { Shield, Clock, Download, AlertTriangle, Loader2, EyeOff, Video, FileArchive, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthModal } from "@/components/auth/auth-modal";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { keyFromBase64, decryptBlob } from "@/lib/crypto/e2e";
import { unzipSync } from "fflate";
import { ErrorBoundary } from "@/components/shared/error-boundary";

function cleanupLocalStorage(token: string) {
  localStorage.removeItem(`sender_${token}`);
  localStorage.removeItem(`vt_${token}`);
  localStorage.removeItem(`shareurl_${token}`);
}

interface MediaMeta {
  type: "image" | "audio" | "video" | "zip";
  url: string;
  allow_download: boolean;
  original_name: string;
  mime_type: string;
  expires_at: string;
  viewer_token?: string;
  view_once_seconds: number | null;
}

type PageState = "loading" | "ready" | "burned" | "expired" | "deleted" | "claimed" | "no-key" | "decrypt-error" | "error";

function formatExpiry(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h remaining`;
  if (h > 0) return `${h}h ${m}m remaining`;
  return `${m}m remaining`;
}

const STORAGE_KEY = (token: string) => `vt_${token}`;

function JoinButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white" onClick={() => setOpen(true)}>
        Get started free
      </Button>
      <AuthModal open={open} onOpenChange={setOpen} defaultTab="signup" />
    </>
  );
}

function ZipViewer({ decryptedBuffer, originalName, allowDownload }: { decryptedBuffer: ArrayBuffer; originalName: string; allowDownload: boolean }) {
  const [files, setFiles] = useState<{ name: string; size: number }[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    try {
      const entries = unzipSync(new Uint8Array(decryptedBuffer));
      setFiles(Object.entries(entries).map(([name, data]) => ({ name, size: data.length })));
    } catch {
      setFiles([]);
    }
  }, [decryptedBuffer]);

  return (
    <div className="flex flex-col gap-3 py-8 px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600/20">
          <FileArchive className="h-7 w-7 text-blue-400" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-200">{originalName}</p>
          <p className="text-xs text-gray-400">{files.length} file{files.length !== 1 ? "s" : ""} inside</p>
        </div>
      </div>
      {files.length > 0 && (
        <div className="rounded-lg bg-gray-800 overflow-hidden">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-xs text-gray-300 hover:bg-gray-700"
          >
            <span>View contents</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {expanded && (
            <ul className="divide-y divide-gray-700 border-t border-gray-700">
              {files.map((f) => (
                <li key={f.name} className="flex items-center justify-between px-4 py-2 text-xs">
                  <span className="truncate text-gray-300 max-w-[70%]">{f.name}</span>
                  <span className="text-gray-500 shrink-0">{(f.size / 1024).toFixed(1)} KB</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [state, setState] = useState<PageState>("loading");
  const [media, setMedia] = useState<MediaMeta | null>(null);
  const [decryptedUrl, setDecryptedUrl] = useState<string | null>(null);
  const [decryptedBuffer, setDecryptedBuffer] = useState<ArrayBuffer | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [blurred, setBlurred] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isSender, setIsSender] = useState(false);
  const [senderSecret, setSenderSecret] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const decryptedUrlRef = useRef<string | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const burn = () => {
    if (decryptedUrlRef.current) {
      URL.revokeObjectURL(decryptedUrlRef.current);
      decryptedUrlRef.current = null;
    }
    if (countdownRef.current) clearInterval(countdownRef.current);
    setDecryptedUrl(null);
    setState("burned");
    cleanupLocalStorage(token);
  };

  const handleDelete = async () => {
    if (!confirm("Permanently delete this file? The link will stop working immediately.")) return;
    setDeleting(true);
    const headers: HeadersInit = {};
    if (senderSecret) headers["x-sender-secret"] = senderSecret;
    await fetch(`/api/share/${token}`, { method: "DELETE", headers });
    if (decryptedUrlRef.current) URL.revokeObjectURL(decryptedUrlRef.current);
    cleanupLocalStorage(token);
    sessionStorage.removeItem(`sender_secret_${token}`);
    setState("deleted");
  };

  useEffect(() => {
    setIsSender(localStorage.getItem(`sender_${token}`) === "1");
    setSenderSecret(sessionStorage.getItem(`sender_secret_${token}`));
  }, [token]);

  useEffect(() => {
    const keyB64 = window.location.hash.slice(1);
    if (!keyB64) { setState("no-key"); return; }

    const storedViewerToken = localStorage.getItem(STORAGE_KEY(token));
    const storedSenderSecret = sessionStorage.getItem(`sender_secret_${token}`);

    const headers: HeadersInit = {};
    if (storedViewerToken) headers["x-viewer-token"] = storedViewerToken;
    if (storedSenderSecret) headers["x-sender-secret"] = storedSenderSecret;

    fetch(`/api/share/${token}`, { headers })
      .then(async (res) => {
        const data = await res.json() as MediaMeta & { error?: string };

        if (!res.ok) {
          const msg = data.error ?? "Something went wrong";
          if (res.status === 410) {
            if (msg.includes("deleted")) setState("deleted");
            else if (msg.includes("claimed")) setState("claimed");
            else setState("expired");
            cleanupLocalStorage(token);
          } else {
            setErrorMsg(msg);
            setState("error");
          }
          return;
        }

        if (data.viewer_token) {
          localStorage.setItem(STORAGE_KEY(token), data.viewer_token);
        }

        try {
          const blobRes = await fetch(data.url);
          const encryptedBuffer = await blobRes.arrayBuffer();
          const key = await keyFromBase64(keyB64);
          const decrypted = await decryptBlob(encryptedBuffer, key);
          const objectUrl = URL.createObjectURL(new Blob([decrypted], { type: data.mime_type }));
          decryptedUrlRef.current = objectUrl;
          setDecryptedUrl(objectUrl);
          if (data.type === "zip") setDecryptedBuffer(decrypted);
          setMedia(data);
          setState("ready");

          if (data.view_once_seconds) {
            let remaining = data.view_once_seconds;
            setCountdown(remaining);
            countdownRef.current = setInterval(() => {
              remaining -= 1;
              setCountdown(remaining);
              if (remaining <= 0) burn();
            }, 1000);
          }
        } catch {
          setState("decrypt-error");
        }
      })
      .catch(() => {
        setErrorMsg("Failed to load media");
        setState("error");
      });

    return () => {
      if (decryptedUrlRef.current) URL.revokeObjectURL(decryptedUrlRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (state !== "ready") return;
    const blur = () => setBlurred(true);
    const unblur = () => setBlurred(false);
    const onVisibility = () => { if (document.hidden) blur(); else unblur(); };
    window.addEventListener("blur", blur);
    window.addEventListener("focus", unblur);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", unblur);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [state]);

  const stateMessages: Partial<Record<PageState, { title: string; body: string }>> = {
    expired:         { title: "Link expired",           body: "This share link has expired and the media is no longer available." },
    deleted:         { title: "Media deleted",           body: "This media has been permanently deleted." },
    claimed:         { title: "Link already claimed",    body: "This link was set to single recipient and has already been opened by someone else." },
    burned:          { title: "Media destroyed",         body: "This media was set to self-destruct after viewing. It has been permanently removed from your browser." },
    "no-key":        { title: "Missing decryption key",  body: "The decryption key is missing from the URL. Make sure you copied the full link." },
    "decrypt-error": { title: "Decryption failed",       body: "The file could not be decrypted. The key in the link may be incorrect or the file was corrupted." },
  };

  const stateMsg = stateMessages[state];

  return (
    <ErrorBoundary>
    <main className="flex flex-1 items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-2xl">

        {state === "loading" && (
          <div className="flex flex-col items-center gap-3 text-gray-400">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-sm">Decrypting media...</p>
          </div>
        )}

        {stateMsg && (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
              <AlertTriangle className="h-7 w-7 text-gray-400" />
            </div>
            <h1 className="text-xl font-semibold text-gray-900">{stateMsg.title}</h1>
            <p className="mt-2 text-sm text-gray-500">{stateMsg.body}</p>
            <Link href="/" className="mt-6 inline-block text-sm text-blue-600 hover:underline">
              Share your own media →
            </Link>
          </div>
        )}

        {state === "error" && (
          <div className="rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
            <p className="text-sm text-red-500">{errorMsg}</p>
          </div>
        )}

        {state === "ready" && media && decryptedUrl && (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

            {/* Sender delete bar */}
            {isSender && (
              <div className="flex items-center justify-between bg-red-50 px-5 py-2.5 border-b border-red-100">
                <p className="text-xs text-red-600 font-medium">You shared this file</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 text-xs border-red-200 text-red-600 hover:bg-red-100 hover:text-red-700"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  Delete file
                </Button>
              </div>
            )}

            {/* Countdown bar */}
            {countdown !== null && media.view_once_seconds && (
              <div className="flex items-center justify-between bg-orange-50 px-5 py-2.5 border-b border-orange-100">
                <p className="text-xs font-medium text-orange-700">
                  Self-destructs in {countdown}s
                </p>
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-orange-200">
                  <div
                    className="h-full bg-orange-500 transition-all duration-1000"
                    style={{ width: `${(countdown / media.view_once_seconds) * 100}%` }}
                  />
                </div>
              </div>
            )}

            <div
              className={cn("relative bg-gray-900", media.type === "image" ? "select-none" : "")}
              onContextMenu={(e) => e.preventDefault()}
            >
              {blurred && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-gray-900/90 backdrop-blur-xl">
                  <EyeOff className="h-8 w-8 text-gray-400" />
                  <p className="text-sm text-gray-400">Click to resume viewing</p>
                </div>
              )}

              {media.type === "image" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={decryptedUrl}
                  alt={media.original_name}
                  draggable={false}
                  className="mx-auto max-h-[70vh] w-full object-contain"
                  style={{ pointerEvents: media.allow_download ? "auto" : "none" }}
                />
              )}

              {media.type === "video" && (
                <video
                  src={decryptedUrl}
                  controls
                  controlsList={media.allow_download ? undefined : "nodownload"}
                  className="mx-auto max-h-[70vh] w-full"
                  style={{ pointerEvents: media.allow_download ? "auto" : "none" }}
                />
              )}

              {media.type === "zip" && decryptedBuffer && (
                <ZipViewer decryptedBuffer={decryptedBuffer} originalName={media.original_name} allowDownload={media.allow_download} />
              )}

              {media.type === "audio" && (
                <div className="flex flex-col items-center justify-center gap-4 py-16 px-6">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600/20">
                    <Shield className="h-9 w-9 text-blue-400" />
                  </div>
                  <p className="text-sm text-gray-300">{media.original_name}</p>
                  <audio
                    src={decryptedUrl}
                    controls
                    controlsList={media.allow_download ? undefined : "nodownload"}
                    className="w-full max-w-sm"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <Clock className="h-3.5 w-3.5" />
                {formatExpiry(media.expires_at)}
              </div>
              <div className="flex items-center gap-3">
                {media.allow_download && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 text-xs"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = decryptedUrl;
                      a.download = media.original_name;
                      a.click();
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </Button>
                )}
                <Link href="/" className="text-xs text-blue-600 hover:underline">
                  Share your own →
                </Link>
              </div>
            </div>

            {!media.allow_download && (
              <div className="border-t border-gray-100 bg-gray-50 px-5 py-3">
                <p className="text-center text-xs text-gray-400">
                  The owner has disabled downloading for this media.
                </p>
              </div>
            )}

            <div className="border-t border-gray-100 bg-gradient-to-r from-blue-50 to-white px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-800">Want to share your own?</p>
                  <p className="text-xs text-gray-500">Free account. No credit card. Files auto-delete.</p>
                </div>
                <JoinButton />
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
    </ErrorBoundary>
  );
}
