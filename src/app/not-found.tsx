import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="font-mono text-xs text-accent">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">없는 페이지입니다</h1>
      <p className="mt-2 text-sm text-muted">주소가 바뀌었거나 이미 지워진 기록입니다.</p>
      <Link href="/" className={`${buttonClass("primary")} mt-6`}>
        개요로
      </Link>
    </div>
  );
}
