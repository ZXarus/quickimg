"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, Trash2, Loader2 } from "lucide-react";

export function HistoryActions({ id, token, expired }: { id: string; token: string; expired: boolean }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [fullUrl, setFullUrl] = useState<string | null>(null);

  useEffect(() => {
    setFullUrl(localStorage.getItem(`shareurl_${token}`));
  }, [token]);

  const copy = () => {
    if (!fullUrl) return;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const del = async () => {
    if (!confirm("Permanently delete this file?")) return;
    setDeleting(true);
    await fetch(`/api/media/${id}`, { method: "DELETE" });
    router.refresh();
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      {!expired && fullUrl && (
        <button onClick={copy} className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      )}
      <button onClick={del} disabled={deleting} className="text-gray-300 hover:text-red-500 transition-colors">
        {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      </button>
    </div>
  );
}
