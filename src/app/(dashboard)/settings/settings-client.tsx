"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogOut, UserCircle, Zap } from "lucide-react";
import Link from "next/link";

export function SettingsClient({ email, plan, createdAt }: { email: string; plan: string; createdAt: string }) {
  const router = useRouter();

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Settings</h1>
        <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">← Dashboard</Link>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Account</p>
          <div className="flex items-center gap-3">
            <UserCircle className="h-8 w-8 text-gray-300" />
            <div>
              <p className="text-sm font-medium text-gray-800">{email}</p>
              <p className="text-xs text-gray-400">Member since {new Date(createdAt).toLocaleDateString()}</p>
            </div>
            <Badge className="ml-auto capitalize" variant={plan === "pro" ? "default" : "outline"}>
              {plan}
            </Badge>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Plan</p>
          {plan === "free" ? (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">You&apos;re on the Free plan.</p>
              <Link href="/billing" className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
                <Zap className="h-3.5 w-3.5" /> Upgrade to Pro
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">You&apos;re on the Pro plan.</p>
              <Link href="/billing" className="text-sm text-gray-400 hover:underline">Manage billing</Link>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-red-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Danger zone</p>
          <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
