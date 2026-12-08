import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { SiteNav, SiteNavFallback } from "@/components/site-nav";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "도쿄 이직 노트",
    template: "%s · 도쿄 이직 노트",
  },
  description: "도쿄 IT 이직을 위한 개인용 공고, 전형, 스카우트 기록",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${notoSansKr.className} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <Suspense fallback={<SiteNavFallback />}>
          <SiteNav />
        </Suspense>
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 pb-24 md:pb-10">{children}</main>
      </body>
    </html>
  );
}
