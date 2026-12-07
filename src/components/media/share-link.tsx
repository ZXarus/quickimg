"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Check, Copy, ExternalLink, QrCode, X, Bell, BellOff } from "lucide-react";
import QRCode from "qrcode";

interface ShareLinkProps {
  token: string;
  encKey: string;
  senderSecret: string;
}

type NotifyState = "idle" | "subscribed" | "denied" | "unsupported";

async function registerPush(token: string, senderSecret: string): Promise<NotifyState> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "denied";

  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;

    const existing = await reg.pushManager.getSubscription();
    const subscription = existing ?? await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    });

    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json", "x-sender-secret": senderSecret },
      body: JSON.stringify({ shareToken: token, subscription }),
    });

    return "subscribed";
  } catch {
    return "unsupported";
  }
}

export function ShareLink({ token, encKey, senderSecret }: ShareLinkProps) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [notifyState, setNotifyState] = useState<NotifyState>("idle");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const url = `${window.location.origin}/s/${token}#${encKey}`;

  useEffect(() => {
    // Store sender secret in sessionStorage (not localStorage) — cleared when tab closes
    sessionStorage.setItem(`sender_secret_${token}`, senderSecret);
    localStorage.setItem(`sender_${token}`, "1");
    localStorage.setItem(`shareurl_${token}`, url);
    if (!("Notification" in window)) setNotifyState("unsupported");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [token, url, senderSecret]);

  useEffect(() => {
    if (showQr && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, url, { width: 200, margin: 2 });
    }
  }, [showQr, url]);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNotify = async () => {
    if (notifyState === "subscribed") return;
    const result = await registerPush(token, senderSecret);
    setNotifyState(result);
  };

  const notifyLabel = {
    idle:        "Notify me when viewed",
    subscribed:  "Notifications on",
    denied:      "Permission denied",
    unsupported: "Not supported",
  }[notifyState];

  return (
    <div className="w-full rounded-xl border border-blue-200 bg-blue-50 p-4">
      <p className="mb-3 text-sm font-medium text-blue-800">Your share link is ready</p>
      <div className="flex items-center gap-2">
        <div className="flex-1 truncate rounded-lg border border-blue-200 bg-white px-3 py-2 font-mono text-xs text-gray-600">
          {url}
        </div>
        <div className="relative">
          <Button
            size="sm"
            className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white"
            onClick={copy}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
          {copied && (
            <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-xs text-white shadow-md">
              Copied!
            </span>
          )}
        </div>
        <button
          onClick={() => setShowQr((v) => !v)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-blue-600 transition-colors"
          title="Show QR code"
        >
          {showQr ? <X className="h-4 w-4" /> : <QrCode className="h-4 w-4" />}
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:text-blue-600 transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>

      {showQr && (
        <div className="mt-3 flex justify-center rounded-lg border border-blue-100 bg-white p-3">
          <canvas ref={canvasRef} />
        </div>
      )}

      {/* Push notification subscribe */}
      {notifyState !== "unsupported" && (
        <button
          onClick={handleNotify}
          disabled={notifyState === "subscribed" || notifyState === "denied"}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs text-blue-700 transition-colors hover:bg-blue-50 disabled:cursor-default disabled:opacity-60"
        >
          {notifyState === "subscribed" ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
          {notifyLabel}
        </button>
      )}

      <p className="mt-2 text-xs text-blue-600">
        Only people with this link can decrypt and view the media.
      </p>
    </div>
  );
}
