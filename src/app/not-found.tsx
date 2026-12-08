import Link from "next/link";
import { secondaryButtonClass } from "@/components/classes";

export default function NotFound() {
  return (
    <div className="rounded-2xl border border-line bg-paper-2 p-6">
      <h1 className="text-lg font-semibold">없는 페이지입니다</h1>
      <p className="mt-2 text-sm text-ink-soft">주소가 바뀌었거나 이미 지운 기록일 수 있습니다.</p>
      <Link href="/" className={`${secondaryButtonClass} mt-4`}>
        홈으로
      </Link>
    </div>
  );
}
