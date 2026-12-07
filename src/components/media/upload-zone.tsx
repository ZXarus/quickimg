"use client";

import { useState, useRef, useCallback, useEffect, type DragEvent, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ExpirySelector } from "@/components/media/expiry-selector";
import { VoiceRecorder } from "@/components/media/voice-recorder";
import { ShareLink } from "@/components/media/share-link";
import { validateFile, getMediaType, formatBytes } from "@/lib/media/limits";
import { type ExpiryOption, ACCEPTED_IMAGE_TYPES, ACCEPTED_VIDEO_TYPES } from "@/types/media";
import { ImageIcon, Music, Video, FileArchive, X, Upload, Loader2, Download, Ban, UserCheck, Timer } from "lucide-react";
import { generateKey, keyToBase64, encryptFile } from "@/lib/crypto/e2e";
import { zipFiles } from "@/lib/crypto/zip";

type UploadState = "idle" | "encrypting" | "uploading" | "done" | "error";

interface SelectedFile {
  file: File;
  preview?: string;
}

function FileIcon({ type }: { type: string }) {
  if (ACCEPTED_IMAGE_TYPES.includes(type)) return <ImageIcon className="h-6 w-6 text-blue-600" />;
  if (ACCEPTED_VIDEO_TYPES.includes(type)) return <Video className="h-6 w-6 text-blue-600" />;
  if (type.includes("zip") || type === "application/octet-stream") return <FileArchive className="h-6 w-6 text-blue-600" />;
  return <Music className="h-6 w-6 text-blue-600" />;
}

export function UploadZone() {
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<SelectedFile[]>([]);
  const [expiry, setExpiry] = useState<ExpiryOption>("24h");
  const [allowDownload, setAllowDownload] = useState(true);
  const [singleRecipient, setSingleRecipient] = useState(false);
  const [viewOnceSecs, setViewOnceSecs] = useState<number | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [encKey, setEncKey] = useState<string | null>(null);
  const [senderSecret, setSenderSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const isBatch = selected.length > 1;
  // For single file, derive media type; batch always becomes a zip
  const singleType = selected.length === 1 ? getMediaType(selected[0]!.file) : null;

  const handleFiles = useCallback((files: File[]) => {
    const valid: SelectedFile[] = [];
    for (const file of files) {
      const { valid: ok, error: e } = validateFile(file);
      if (!ok) { setError(e ?? "Invalid file"); return; }
      const preview = ACCEPTED_IMAGE_TYPES.includes(file.type) ? URL.createObjectURL(file) : undefined;
      valid.push({ file, preview });
    }
    setError(null);
    setSelected((prev) => [...prev, ...valid]);
    setUploadState("idle");
    setShareToken(null);
  }, []);

  // Paste to upload — Ctrl+V anywhere on the page
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (uploadState === "done") return;
      const items = Array.from(e.clipboardData?.items ?? []);
      const imageItem = items.find((i) => i.kind === "file" && i.type.startsWith("image/"));
      if (!imageItem) return;
      const file = imageItem.getAsFile();
      if (file) handleFiles([file]);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFiles, uploadState]);

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) handleFiles(files);
  }, [handleFiles]);

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length) handleFiles(files);
  };

  const removeFile = (idx: number) => {
    setSelected((prev) => {
      const next = [...prev];
      if (next[idx]?.preview) URL.revokeObjectURL(next[idx]!.preview!);
      next.splice(idx, 1);
      return next;
    });
  };

  const clearAll = () => {
    selected.forEach((s) => { if (s.preview) URL.revokeObjectURL(s.preview); });
    setSelected([]);
    setShareToken(null);
    setError(null);
    setUploadState("idle");
    if (inputRef.current) inputRef.current.value = "";
  };

  const upload = async () => {
    if (!selected.length) return;
    setUploadState("encrypting");
    setUploadProgress(0);
    setError(null);
    try {
      const key = await generateKey();
      const fileToEncrypt = isBatch ? await zipFiles(selected.map((s) => s.file)) : selected[0]!.file;
      const declaredMime  = isBatch ? "application/zip" : fileToEncrypt.type;
      const encryptedBlob = await encryptFile(fileToEncrypt, key);
      const keyB64 = await keyToBase64(key);
      setUploadState("uploading");

      const form = new FormData();
      form.append("file", new File([encryptedBlob], fileToEncrypt.name, { type: "application/octet-stream" }));
      form.append("expiry", expiry);
      form.append("mimeType", declaredMime);
      form.append("allowDownload", String(allowDownload));
      form.append("singleRecipient", String(singleRecipient));
      if (viewOnceSecs) form.append("viewOnceSecs", String(viewOnceSecs));

      // Use XHR for real upload progress
      const { token, senderSecret } = await new Promise<{ token: string; senderSecret: string }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/media/upload");
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
          const data = JSON.parse(xhr.responseText) as { token?: string; senderSecret?: string; error?: string };
          if (xhr.status >= 400) reject(new Error(data.error ?? "Upload failed"));
          else resolve({ token: data.token ?? "", senderSecret: data.senderSecret ?? "" });
        };
        xhr.onerror = () => reject(new Error("Upload failed"));
        xhr.send(form);
      });

      setShareToken(token);
      setEncKey(keyB64);
      setSenderSecret(senderSecret);
      setUploadState("done");
      const shareUrl = `${window.location.origin}/s/${token}#${keyB64}`;
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setUploadState("error");
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Drop zone — always visible until done */}
      {uploadState !== "done" && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed py-10 transition-colors",
            dragging ? "border-blue-400 bg-blue-50" : "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/50"
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
            <Upload className="h-6 w-6 text-blue-600" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">
              Drop files here or <span className="text-blue-600">browse</span>
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Images (incl. GIF) · Audio · Video up to 200MB · Multiple files → zip · or paste an image
            </p>
          </div>
          <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,audio/mpeg,audio/wav,video/mp4,video/webm,video/quicktime" className="hidden" onChange={onInputChange} />
        </div>
      )}

      {/* Selected file list */}
      {selected.length > 0 && uploadState !== "done" && (
        <div className="space-y-2">
          {isBatch && (
            <p className="text-xs text-gray-500 font-medium">{selected.length} files — will be zipped into one encrypted archive</p>
          )}
          {selected.map((s, i) => (
            <div key={i} className="relative flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
              {ACCEPTED_IMAGE_TYPES.includes(s.file.type) && s.preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.preview} alt="preview" className="h-12 w-12 rounded-lg object-cover shrink-0" />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                  <FileIcon type={s.file.type} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-800">{s.file.name}</p>
                <p className="text-xs text-gray-400">{formatBytes(s.file.size)}</p>
              </div>
              <button onClick={() => removeFile(i)} className="shrink-0 flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {isBatch && (
            <button onClick={clearAll} className="text-xs text-red-400 hover:underline">Clear all</button>
          )}
        </div>
      )}

      {/* Voice recorder — only when no files selected */}
      {selected.length === 0 && uploadState !== "done" && (
        <>
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-100" />
            <span className="text-xs text-gray-400">or</span>
            <div className="h-px flex-1 bg-gray-100" />
          </div>
          <VoiceRecorder onRecordingComplete={(f) => handleFiles([f])} />
        </>
      )}

      {/* Options */}
      {selected.length > 0 && uploadState !== "done" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ExpirySelector value={expiry} onChange={setExpiry} />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAllowDownload((v) => !v)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  allowDownload ? "border-blue-200 bg-blue-50 text-blue-700" : "border-gray-200 bg-gray-50 text-gray-500"
                )}
              >
                {allowDownload ? <><Download className="h-4 w-4" /> Download allowed</> : <><Ban className="h-4 w-4" /> No download</>}
              </button>

              {/* View-once: only for single image/video, not batch */}
              {!isBatch && singleType !== "audio" && (
                <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setViewOnceSecs(null)}
                    className={cn("px-2.5 py-1.5 transition-colors", viewOnceSecs === null ? "bg-blue-600 text-white" : "text-gray-500 hover:text-gray-700")}
                  >
                    <Timer className="h-4 w-4" />
                  </button>
                  {([10, 30, 60] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setViewOnceSecs(s)}
                      className={cn("px-2.5 py-1.5 text-xs transition-colors", viewOnceSecs === s ? "bg-blue-600 text-white" : "text-gray-500 hover:text-gray-700")}
                    >
                      {s}s
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setSingleRecipient((v) => !v)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  singleRecipient ? "border-blue-200 bg-blue-50 text-blue-700" : "border-gray-200 bg-gray-50 text-gray-500"
                )}
              >
                <UserCheck className="h-4 w-4" />
                {singleRecipient ? "Single recipient" : "Open access"}
              </button>
            </div>
          </div>

          <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" onClick={upload} disabled={uploadState === "encrypting" || uploadState === "uploading"}>
            {uploadState === "encrypting"
              ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> {isBatch ? "Zipping & encrypting..." : "Encrypting..."}</>
              : uploadState === "uploading"
              ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...</>
              : isBatch ? `Share ${selected.length} files as zip` : "Generate share link"}
          </Button>
          {uploadState === "uploading" && uploadProgress > 0 && (
            <div className="w-full overflow-hidden rounded-full bg-gray-100 h-1.5">
              <div
                className="h-full bg-blue-500 transition-all duration-200"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>
      )}

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {uploadState === "done" && shareToken && encKey && senderSecret && (
        <ShareLink token={shareToken} encKey={encKey} senderSecret={senderSecret} />
      )}
    </div>
  );
}
