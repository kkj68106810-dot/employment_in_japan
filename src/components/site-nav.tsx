"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const links = [
  { href: "/", label: "홈" },
  { href: "/postings", label: "공고" },
  { href: "/board", label: "보드" },
  { href: "/scouts", label: "스카우트" },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNavFallback() {
  return <NavFrame pathname={null} />;
}

export function SiteNav() {
  const pathname = usePathname();
  return <NavFrame pathname={pathname} />;
}

function NavFrame({ pathname }: { pathname: string | null }) {
  return (
    <>
      <header className="border-b border-line bg-paper-2/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span
              aria-hidden
              className="grid h-9 w-9 place-items-center rounded-lg bg-seal text-sm font-semibold text-white"
            >
              東
            </span>
            <span>
              <span className="block text-sm font-semibold leading-tight">도쿄 이직 노트</span>
              <span className="block text-xs text-ink-soft">Spring · Next · Vue · AWS</span>
            </span>
          </Link>
          <nav className="hidden md:block" aria-label="주요">
            <ul className="flex gap-1">
              {links.map((link) => (
                <li key={link.href}>
                  <NavLink
                    href={link.href}
                    label={link.label}
                    active={pathname != null && isActive(pathname, link.href)}
                  />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper-2/95 backdrop-blur md:hidden"
        aria-label="주요"
      >
        <ul className="grid grid-cols-4 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          {links.map((link) => {
            const active = pathname != null && isActive(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "block px-2 py-3 text-center text-sm font-medium",
                    active ? "text-seal" : "text-ink-soft",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full px-3 py-2 text-sm font-medium",
        active ? "bg-ink text-paper-2" : "text-ink-soft hover:bg-paper hover:text-ink",
      )}
    >
      {label}
    </Link>
  );
}
