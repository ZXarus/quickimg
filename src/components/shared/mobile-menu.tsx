"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { NavbarAuthButtons } from "@/components/shared/navbar-auth-buttons";

export function MobileMenu({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative md:hidden">
      <button
        className="flex items-center justify-center rounded-lg p-2 text-gray-500 hover:bg-gray-100"
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle menu"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-gray-100 bg-white p-3 shadow-lg">
          <nav className="flex flex-col gap-1">
            <Link
              href="/#how-it-works"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-blue-600"
            >
              How it works
            </Link>
            <Link
              href="/#features"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-blue-600"
            >
              Privacy
            </Link>
            <div className="my-1 h-px bg-gray-100" />
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-blue-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
              >
                Dashboard
              </Link>
            ) : (
              <NavbarAuthButtons />
            )}
          </nav>
        </div>
      )}
    </div>
  );
}
