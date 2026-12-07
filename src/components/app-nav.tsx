"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Boxes,
  Truck,
  ClipboardList,
  CalendarDays,
  Store,
  MoreHorizontal,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/sign-out-button";

const primaryLinks = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/orders", label: "Orders", icon: ClipboardList },
];

const catalogLinks = [
  { href: "/products", label: "Products", icon: Boxes },
  { href: "/packages", label: "Packages", icon: Package },
  { href: "/suppliers", label: "Suppliers", icon: Truck },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname.startsWith(href);
}

function catalogActive(pathname: string) {
  return catalogLinks.some((link) => isActive(pathname, link.href));
}

export function AppNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4">
          <Link
            href="/dashboard"
            className="shrink-0 text-lg font-semibold tracking-tight text-teal-800"
          >
            Stoks
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {primaryLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "rounded-lg px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  isActive(pathname, href)
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {label}
              </Link>
            ))}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((o) => !o)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm font-medium",
                  catalogActive(pathname) || moreOpen
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-600 hover:bg-slate-100",
                )}
              >
                Catalog
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {moreOpen ? (
                <div className="absolute right-0 z-50 mt-1 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                  {catalogLinks.map(({ href, label, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
                        isActive(pathname, href)
                          ? "bg-teal-50 text-teal-800"
                          : "text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </Link>
                  ))}
                  <Link
                    href="/shop"
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Store className="h-4 w-4" />
                    Shop preview
                  </Link>
                  <div className="my-1 border-t border-slate-100" />
                  <div className="px-1 py-1">
                    <SignOutButton className="w-full justify-start" />
                  </div>
                </div>
              ) : null}
            </div>
          </nav>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur md:hidden">
        <div className="mx-auto flex h-16 max-w-4xl items-stretch">
          {primaryLinks.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium",
                isActive(pathname, href) ? "text-teal-700" : "text-slate-500",
              )}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium",
              catalogActive(pathname) || moreOpen
                ? "text-teal-700"
                : "text-slate-500",
            )}
          >
            <MoreHorizontal className="h-5 w-5" />
            More
          </button>
        </div>
      </nav>

      {moreOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40"
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 pb-8 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">More</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[...catalogLinks, { href: "/shop", label: "Shop preview", icon: Store }].map(
                ({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-medium",
                      isActive(pathname, href)
                        ? "border-teal-300 bg-teal-50 text-teal-800"
                        : "bg-white text-slate-700",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                ),
              )}
            </div>
            <div className="mt-3">
              <SignOutButton className="w-full" />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
