import Link from "next/link";
import { Suspense } from "react";
import { FIT_CRITERIA } from "@/lib/fit-criteria";
import { NavFallback, NavLinks } from "@/components/shell/nav-links";
import { QuickAdd } from "@/components/shell/quick-add";
import { ThemeToggle } from "@/components/shell/theme-toggle";

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-md">
      <span className="grid size-7 place-items-center rounded-md border border-line bg-raised font-mono text-xs text-accent">
        k
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-medium tracking-tight">kōho</span>
        <span className="block text-[11px] text-faint">도쿄 이직</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface/85 px-3 py-4 backdrop-blur lg:flex">
        <Wordmark />
        <nav className="mt-6" aria-label="주 메뉴">
          <Suspense fallback={<NavFallback />}>
            <NavLinks />
          </Suspense>
        </nav>
        <div className="mt-auto space-y-2 border-t border-line pt-4">
          <p className="px-2 font-mono text-[10px] leading-5 text-faint">
            {FIT_CRITERIA.salary.description}
            <br />
            {FIT_CRITERIA.remote.description}
            <br />
            {FIT_CRITERIA.companyType.description}
          </p>
          <p className="px-2 text-[11px] text-faint">
            <kbd className="rounded border border-line bg-raised px-1 font-mono text-[10px]">C</kbd> 빠른 추가
            <span className="mx-1.5">·</span>
            <kbd className="rounded border border-line bg-raised px-1 font-mono text-[10px]">/</kbd> 검색
          </p>
        </div>
      </aside>

      <div className="flex min-h-full flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line/80 bg-canvas/80 px-4 py-3 backdrop-blur lg:px-8">
          <div className="lg:hidden">
            <Wordmark />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1 text-[11px] text-faint md:inline-flex">
              <kbd className="rounded border border-line bg-raised px-1 font-mono text-[10px]">C</kbd>
              빠른 추가
            </span>
            <ThemeToggle />
            <QuickAdd />
          </div>
        </header>
        <main id="content" className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/92 backdrop-blur lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="주 메뉴"
      >
        <Suspense fallback={<NavFallback orientation="bar" />}>
          <NavLinks orientation="bar" />
        </Suspense>
      </nav>
    </div>
  );
}
