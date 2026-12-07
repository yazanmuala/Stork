"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SignOutButtonProps = {
  className?: string;
  variant?: "header" | "mobile";
};

export function SignOutButton({
  className,
  variant = "header",
}: SignOutButtonProps) {
  const [pending, startTransition] = useTransition();

  if (variant === "mobile") {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => signOut())}
        className={cn(
          "flex min-w-[4.5rem] flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium text-slate-500",
          className,
        )}
      >
        <LogOut className="h-5 w-5" />
        {pending ? "…" : "Sign out"}
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      className={className}
      onClick={() => startTransition(() => signOut())}
    >
      <LogOut className="h-4 w-4" />
      {pending ? "Signing out…" : "Sign out"}
    </Button>
  );
}
