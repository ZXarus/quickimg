import Link from "next/link";
import { Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { NavbarAuthButtons } from "@/components/shared/navbar-auth-buttons";
import { MobileMenu } from "@/components/shared/mobile-menu";

export async function Navbar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
            <Shield className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-bold text-gray-900">QuickImg</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link href="/#how-it-works" className="text-sm text-gray-500 hover:text-blue-600 transition-colors">
            How it works
          </Link>
          <Link href="/#features" className="text-sm text-gray-500 hover:text-blue-600 transition-colors">
            Privacy
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <span className="text-sm text-gray-500 truncate max-w-[160px]">{user.email}</span>
                <Link href="/dashboard" className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors">
                  Dashboard
                </Link>
              </>
            ) : (
              <NavbarAuthButtons />
            )}
          </div>
          <MobileMenu isLoggedIn={!!user} />
        </div>
      </div>
    </header>
  );
}
