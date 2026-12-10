"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, Columns3, Inbox, LayoutDashboard, Mail, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const items: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "개요", icon: LayoutDashboard },
  { href: "/postings", label: "공고", icon: Briefcase },
  { href: "/board", label: "보드", icon: Columns3 },
  { href: "/scouts", label: "스카우트", icon: Inbox },
  { href: "/import", label: "수집", icon: Mail },
];

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ orientation = "rail" }: { orientation?: "rail" | "bar" }) {
  const pathname = usePathname();
  return (
    <ul className={cn(orientation === "bar" ? "grid grid-cols-5" : "flex flex-col gap-1")}>
      {items.map((item) => {
        const on = active(pathname, item.href);
        const Icon = item.icon;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-md text-sm transition-colors",
                orientation === "bar" ? "flex-col gap-1 px-1 py-2 text-[11px]" : "px-2.5 py-2",
                on ? "bg-accent/10 text-ink" : "text-muted hover:bg-raised hover:text-ink",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function NavFallback({ orientation = "rail" }: { orientation?: "rail" | "bar" }) {
  return (
    <ul className={cn(orientation === "bar" ? "grid grid-cols-5" : "flex flex-col gap-1")} aria-hidden>
      {items.map((item) => (
        <li key={item.href} className={cn("rounded-md bg-raised/70", orientation === "bar" ? "h-12" : "h-9")} />
      ))}
    </ul>
  );
}
