import { cardClass } from "@/components/classes";

export function DatabaseSetup() {
  return (
    <div className={cardClass}>
      <h2 className="text-lg font-semibold">데이터베이스가 아직 없습니다</h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        프로젝트 루트에서 <code className="rounded bg-paper px-1">npx prisma migrate dev</code> 를 실행하세요.
        가짜 예시는 <code className="rounded bg-paper px-1">npm run db:seed</code> 로 넣을 수 있습니다.
      </p>
    </div>
  );
}
