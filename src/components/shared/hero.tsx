import { UploadZone } from "@/components/media/upload-zone";
import { Badge } from "@/components/ui/badge";
import { Lock, LayoutDashboard, Trash2, Eye, Zap } from "lucide-react";
import { HeroAuthCTA } from "@/components/shared/hero-auth-cta";
import { createClient } from "@/lib/supabase/server";

export async function Hero() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <section className="relative overflow-hidden bg-white py-12 md:py-24">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e0e7ff_1px,transparent_1px),linear-gradient(to_bottom,#e0e7ff_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-blue-100 opacity-40 blur-3xl" />

      <div className="relative mx-auto max-w-5xl px-4">
        <div className="mb-8 flex flex-col items-center text-center">
          <Badge className="mb-5 border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50 gap-1.5">
            <Lock className="h-3 w-3" /> End-to-end encrypted · Auto-deletes
          </Badge>
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl md:text-6xl">
            Share media that{" "}
            <span className="text-blue-600">disappears.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-gray-500 sm:text-lg">
            Upload images or voice recordings, set an expiry time, and share a secure link.
            No permanent storage. No tracking. Just temporary, private sharing.
          </p>
        </div>

        {/* Live upload zone */}
        <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-6 shadow-xl shadow-blue-100/50">
          <div className="mb-4 flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
            <span className="ml-2 text-xs text-gray-400">quickimg.app</span>
          </div>
          <UploadZone />
        </div>

        {/* Auth CTA for guests */}
        {!user && (
          <div className="mx-auto mt-6 max-w-2xl">
            <div className="relative overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-600 to-blue-700 p-5 sm:p-7 shadow-lg shadow-blue-200">
              {/* decorative glow */}
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-blue-200">Free account · No credit card</p>
                  <p className="mt-1 text-lg font-bold text-white sm:text-xl">Unlock your dashboard</p>
                  <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {[
                      { icon: LayoutDashboard, label: "Manage all your uploads" },
                      { icon: Trash2,          label: "Delete shares anytime" },
                      { icon: Eye,             label: "See if links were viewed" },
                      { icon: Zap,             label: "Faster upload history" },
                    ].map(({ icon: Icon, label }) => (
                      <li key={label} className="flex items-center gap-2 text-sm text-blue-100">
                        <Icon className="h-3.5 w-3.5 shrink-0 text-blue-300" />
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
                <HeroAuthCTA />
              </div>
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-gray-400">
          No account needed to share · Sign up to manage your uploads
        </p>
      </div>
    </section>
  );
}
