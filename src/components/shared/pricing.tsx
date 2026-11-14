import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";
import { PLANS } from "@/lib/stripe/plans";
import { cn } from "@/lib/utils";

const FREE_FEATURES = [
  "Up to 5 images per batch",
  "10MB max file size",
  "Compress, resize & convert",
  "Last 10 images in history",
  "Shareable links (24h expiry)",
];

const PRO_FEATURES = [
  "Up to 50 images per batch",
  "50MB max file size",
  "All free features",
  "Unlimited history",
  "Shareable links (7 day expiry)",
  "Priority processing",
];

export function Pricing() {
  const free = PLANS.free;
  const pro = PLANS.pro;

  return (
    <section id="pricing" className="bg-gray-50 py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-14 text-center">
          <h2 className="text-4xl font-bold text-gray-900">Simple, honest pricing</h2>
          <p className="mt-4 text-lg text-gray-500">
            Start free. Upgrade when you need more.
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
          {/* Free */}
          <Card className="border-gray-200 bg-white shadow-none">
            <CardHeader className="p-6 pb-0">
              <p className="text-sm font-medium text-gray-500">{free.name}</p>
              <div className="mt-2 flex items-end gap-1">
                <span className="text-5xl font-extrabold text-gray-900">$0</span>
                <span className="mb-1 text-gray-400">/month</span>
              </div>
              <p className="mt-2 text-sm text-gray-500">No credit card required.</p>
            </CardHeader>
            <CardContent className="p-6">
              <Link href="/signup" className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Get started free
              </Link>
              <ul className="mt-6 space-y-3">
                {FREE_FEATURES.map((f) => (
                  <li key={f} className="flex items-center gap-3 text-sm text-gray-600">
                    <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    {f}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Pro */}
          <Card className="relative border-blue-200 bg-blue-600 shadow-xl shadow-blue-200">
            <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white text-blue-600 hover:bg-white">
              Most popular
            </Badge>
            <CardHeader className="p-6 pb-0">
              <p className="text-sm font-medium text-blue-200">{pro.name}</p>
              <div className="mt-2 flex items-end gap-1">
                <span className="text-5xl font-extrabold text-white">${pro.price}</span>
                <span className="mb-1 text-blue-200">/month</span>
              </div>
              <p className="mt-2 text-sm text-blue-200">Or $99/year — save 2 months.</p>
            </CardHeader>
            <CardContent className="p-6">
              <Link href="/signup" className={cn(buttonVariants(), "w-full bg-white text-blue-600 hover:bg-blue-50")}>
                Start Pro free for 7 days
              </Link>
              <ul className="mt-6 space-y-3">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex items-center gap-3 text-sm text-white">
                    <Check className="h-4 w-4 shrink-0 text-blue-200" />
                    {f}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
