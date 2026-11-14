import { UploadZone } from "@/components/media/upload-zone";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white py-16 md:py-24">
      {/* Subtle grid background */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e0e7ff_1px,transparent_1px),linear-gradient(to_bottom,#e0e7ff_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-blue-100 opacity-40 blur-3xl" />

      <div className="relative mx-auto max-w-5xl px-4">
        <div className="mb-10 flex flex-col items-center text-center">
          <Badge className="mb-5 border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50 gap-1.5">
            <Lock className="h-3 w-3" /> End-to-end encrypted · Auto-deletes
          </Badge>
          <h1 className="max-w-3xl text-5xl font-extrabold tracking-tight text-gray-900 md:text-6xl">
            Share media that{" "}
            <span className="text-blue-600">disappears.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-gray-500">
            Upload images or voice recordings, set an expiry time, and share a secure link.
            No permanent storage. No tracking. Just temporary, private sharing.
          </p>
        </div>

        {/* Live upload zone */}
        <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-gray-50 p-6 shadow-xl shadow-blue-100/50">
          <div className="mb-4 flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
            <span className="ml-2 text-xs text-gray-400">quickimg.app</span>
          </div>
          <UploadZone />
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">
          No account needed to share · Sign up to manage your uploads
        </p>
      </div>
    </section>
  );
}
