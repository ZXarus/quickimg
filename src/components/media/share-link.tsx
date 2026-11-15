"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Check, Copy, ExternalLink } from "lucide-react";

interface ShareLinkProps {
  token: string;
  encKey: string;
}

export function ShareLink({ token, encKey }: ShareLinkProps) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}/share/${token}#${encKey}`;

  useEffect(() => {
    localStorage.setItem(`sender_${token}`, "1");
  }, [token]);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full rounded-xl border border-blue-200 bg-blue-50 p-4">
      <p className="mb-3 text-sm font-medium text-blue-800">Your share link is ready</p>
      <div className="flex items-center gap-2">
        <div className="flex-1 truncate rounded-lg border border-blue-200 bg-white px-3 py-2 font-mono text-xs text-gray-600">
          {url}
        </div>
        <Button
          size="sm"
          className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white"
          onClick={copy}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </Button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-blue-600 transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
      <p className="mt-2 text-xs text-blue-600">
        Only people with this link can decrypt and view the media.
      </p>
    </div>
  );
}
