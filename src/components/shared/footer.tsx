import Link from "next/link";
import { Shield } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  return (
    <footer className="bg-white">
      <Separator />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600">
              <Shield className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-bold text-gray-900">QuickImg</span>
          </Link>

          <div className="flex items-center gap-6">
            <Link href="/privacy" className="text-sm text-gray-400 hover:text-blue-600 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-sm text-gray-400 hover:text-blue-600 transition-colors">
              Terms of Service
            </Link>
          </div>

          <p className="text-xs text-gray-400">
            © {new Date().getFullYear()} QuickImg. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
