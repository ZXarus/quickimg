"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AuthModal } from "@/components/auth/auth-modal";
import { ArrowRight } from "lucide-react";

export function HeroAuthCTA() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"login" | "signup">("signup");

  const open_ = (t: "login" | "signup") => { setTab(t); setOpen(true); };

  return (
    <>
      <div className="flex shrink-0 flex-col gap-2 sm:items-end">
        <Button
          onClick={() => open_("signup")}
          className="w-full gap-2 bg-white text-blue-600 hover:bg-blue-50 font-semibold shadow-md sm:w-auto"
        >
          Create free account <ArrowRight className="h-4 w-4" />
        </Button>
        <button
          onClick={() => open_("login")}
          className="text-xs text-blue-200 hover:text-white transition-colors"
        >
          Already have an account? Sign in
        </button>
      </div>
      <AuthModal open={open} onOpenChange={setOpen} defaultTab={tab} />
    </>
  );
}
