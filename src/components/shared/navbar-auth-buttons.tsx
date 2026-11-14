"use client";

import { useState } from "react";
import { AuthModal } from "@/components/auth/auth-modal";

export function NavbarAuthButtons() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"login" | "signup">("login");

  const open_ = (t: "login" | "signup") => { setTab(t); setOpen(true); };

  return (
    <>
      <button
        onClick={() => open_("login")}
        className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors px-3 py-1.5"
      >
        Log in
      </button>
      <button
        onClick={() => open_("signup")}
        className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
      >
        Get started free
      </button>
      <AuthModal open={open} onOpenChange={setOpen} defaultTab={tab} />
    </>
  );
}
