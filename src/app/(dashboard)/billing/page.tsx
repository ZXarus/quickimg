import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PLANS } from "@/lib/stripe/plans";
import { Check, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { cn } from "@/lib/utils";

export const metadata = { title: "Billing — QuickImg" };

export default async function BillingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .single();

  const currentPlan = profile?.plan ?? "free";

  const FREE_FEATURES = ["10MB max file size", "Images & audio", "Up to 7 day expiry", "10 uploads in history"];
  const PRO_FEATURES = ["200MB max file size", "Images, audio, video & zip", "Up to 7 day expiry", "Unlimited history", "Priority support"];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Billing</h1>
          <p className="text-sm text-gray-500">
            Current plan: <span className="font-medium capitalize text-gray-700">{currentPlan}</span>
          </p>
        </div>
        <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">← Dashboard</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Free */}
        <div className={cn("rounded-xl border bg-white p-6 shadow-sm", currentPlan === "free" ? "border-blue-200 ring-1 ring-blue-200" : "border-gray-200")}>
          <div className="flex items-center justify-between mb-1">
            <p className="font-semibold text-gray-900">{PLANS.free.name}</p>
            {currentPlan === "free" && <Badge variant="outline" className="text-blue-600 border-blue-200">Current</Badge>}
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-4">$0<span className="text-sm font-normal text-gray-400">/mo</span></p>
          <ul className="space-y-2 mb-6">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                <Check className="h-4 w-4 shrink-0 text-gray-400" />{f}
              </li>
            ))}
          </ul>
          {currentPlan !== "free" && (
            <Button variant="outline" className="w-full" disabled>Downgrade</Button>
          )}
        </div>

        {/* Pro */}
        <div className={cn("rounded-xl border bg-white p-6 shadow-sm", currentPlan === "pro" ? "border-blue-200 ring-1 ring-blue-200" : "border-gray-200")}>
          <div className="flex items-center justify-between mb-1">
            <p className="font-semibold text-gray-900">{PLANS.pro.name}</p>
            {currentPlan === "pro" && <Badge className="bg-blue-600">Current</Badge>}
          </div>
          <p className="text-3xl font-bold text-gray-900 mb-4">${PLANS.pro.price}<span className="text-sm font-normal text-gray-400">/mo</span></p>
          <ul className="space-y-2 mb-6">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                <Check className="h-4 w-4 shrink-0 text-blue-600" />{f}
              </li>
            ))}
          </ul>
          {currentPlan === "free" ? (
            <form action="/api/billing/checkout" method="POST">
              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2">
                <Zap className="h-4 w-4" /> Upgrade to Pro
              </Button>
            </form>
          ) : (
            <form action="/api/billing/portal" method="POST">
              <Button type="submit" variant="outline" className="w-full">Manage subscription</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
