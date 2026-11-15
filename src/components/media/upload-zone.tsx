"use client";

import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ExpirySelector } from "@/components/media/expiry-selector";
import { VoiceRecorder } from "@/components/media/voice-recorder";
import { ShareLink } from "@/components/media/share-link";
import { validateFile, getMediaType, formatBytes } from "@/lib/media/limits";
import { type ExpiryOption, ACCEPTED_IMAGE_TYPES } from "@/types/media";
import { ImageIcon, Music, X, Upload, Loader2, Download, Ban, UserCheck, Timer } from "lucide-react";
import { generateKey, keyToBase64, encryptFile } from "@/lib/crypto/e2e";

type UploadState = "idle" | "uploading" | "done" | "error";

interface SelectedFile {
  file: File;
  preview?: string;
}

export function UploadZone() {
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<SelectedFile | null>(null);
  const [expiry, setExpiry] = useState<ExpiryOption>("24h");
  const [allowDownload, setAllowDownload] = useState(true);
  const [singleRecipient, setSingleRecipient] = useState(false);
  const [viewOnceSecs, setViewOnceSecs] = useState<number | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [encKey, setEncKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    const { valid, error } = validateFile(file);
    if (!valid) { setError(error ?? "Invalid file"); return; }
    setError(null);
    const preview = ACCEPTED_IMAGE_TYPES.includes(file.type)
      ? URL.createObjectURL(file)
      : undefined;
    setSelected({ file, preview });
    setUploadState("idle");
    setShareToken(null);
  }, []);

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const clearSelected = () => {
    if (selected?.preview) URL.revokeObjectURL(selected.preview);
    setSelected(null);
    setShareToken(null);
    setError(null);
    setUploadState("idle");
    if (inputRef.current) inputRef.current.value = "";
  };

  const upload = async () => {
    if (!selected) return;
    setUploadState("uploading");
    setError(null);

    try {
      // 1. Generate key + encrypt file in the browser
      const key = await generateKey();
      const encryptedBlob = await encryptFile(selected.file, key);
      const keyB64 = await keyToBase64(key);

      // 2. Upload the encrypted blob — server never sees plaintext
      const form = new FormData();
      form.append("file", new File([encryptedBlob], selected.file.name, { type: "application/octet-stream" }));
      form.append("expiry", expiry);
      form.append("mimeType", selected.file.type);
      form.append("allowDownload", String(allowDownload));
      form.append("singleRecipient", String(singleRecipient));
      if (viewOnceSecs) form.append("viewOnceSecs", String(viewOnceSecs));

      const res = await fetch("/api/media/upload", { method: "POST", body: form });
      const data = await res.json() as { token?: string; error?: string };

      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      setShareToken(data.token ?? null);
      setEncKey(keyB64);
      setUploadState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setUploadState("error");
    }
  };

  const mediaType = selected ? getMediaType(selected.file) : null;

  return (
    <div className="w-full space-y-4">
      {/* Drop zone */}
      {!selected && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed py-12 transition-colors",
            dragging
              ? "border-blue-400 bg-blue-50"
              : "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/50"
          )}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
            <Upload className="h-6 w-6 text-blue-600" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">
              Drop your file here or <span className="text-blue-600">browse</span>
            </p>
            <p className="mt-1 text-xs text-gray-400">
              JPG, PNG, WebP up to 10MB · MP3, WAV up to 25MB
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,audio/mpeg,audio/wav"
            className="hidden"
            onChange={onInputChange}
          />
        </div>
      )}

      {/* File preview */}
      {selected && (
        <div className="relative rounded-xl border border-gray-200 bg-white p-4">
          <button
            onClick={clearSelected}
            className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-center gap-3">
            {mediaType === "image" && selected.preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selected.preview} alt="preview" className="h-14 w-14 rounded-lg object-cover" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-blue-50">
                {mediaType === "image"
                  ? <ImageIcon className="h-6 w-6 text-blue-600" />
                  : <Music className="h-6 w-6 text-blue-600" />
                }
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-800">{selected.file.name}</p>
              <p className="text-xs text-gray-400">{formatBytes(selected.file.size)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Voice recorder */}
      {!selected && (
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-100" />
          <span className="text-xs text-gray-400">or</span>
          <div className="h-px flex-1 bg-gray-100" />
        </div>
      )}
      {!selected && <VoiceRecorder onRecordingComplete={handleFile} />}

      {/* Settings row — expiry + download toggle */}
      {selected && uploadState !== "done" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ExpirySelector value={expiry} onChange={setExpiry} />
            <div className="flex flex-wrap gap-2">
              {/* Download toggle */}
              <button
                type="button"
                onClick={() => setAllowDownload((v) => !v)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  allowDownload
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-gray-200 bg-gray-50 text-gray-500"
                )}
              >
                {allowDownload
                  ? <><Download className="h-4 w-4" /> Download allowed</>
                  : <><Ban className="h-4 w-4" /> No download</>
                }
              </button>
              {/* View once toggle */}
              <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 text-sm overflow-hidden">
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
                    className={cn("px-2.5 py-1.5 transition-colors text-xs", viewOnceSecs === s ? "bg-blue-600 text-white" : "text-gray-500 hover:text-gray-700")}
                  >
                    {s}s
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSingleRecipient((v) => !v)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors",
                  singleRecipient
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-gray-200 bg-gray-50 text-gray-500"
                )}
              >
                <UserCheck className="h-4 w-4" />
                {singleRecipient ? "Single recipient" : "Open access"}
              </button>
            </div>
          </div>

          <Button
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            onClick={upload}
            disabled={uploadState === "uploading"}
          >
            {uploadState === "uploading" ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...</>
            ) : (
              "Generate share link"
            )}
          </Button>
        </div>
      )}

      {/* Error */}
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
      )}

      {/* Share link */}
      {uploadState === "done" && shareToken && encKey && (
        <ShareLink token={shareToken} encKey={encKey} />
      )}
    </div>
  );
}
