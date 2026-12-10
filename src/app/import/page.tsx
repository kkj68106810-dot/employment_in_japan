import { Suspense } from "react";
import { connection } from "next/server";
import { ImportPanel } from "@/components/import/import-panel";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";
import { gmailStatus } from "@/lib/ingest/gmail";

const errors: Record<string, string> = {
  config: "Gmail 클라이언트 ID가 없습니다. README의 설정을 마치거나, 아래에 메일을 붙여 넣으세요.",
  state: "연결 확인에 실패했습니다. 다시 연결해 주세요.",
  denied: "Gmail 연결이 취소되었습니다.",
  code: "인증 코드가 없습니다. 다시 연결해 주세요.",
  token: "토큰을 저장하지 못했습니다. 클라이언트 비밀과 리디렉션 주소를 확인해 주세요.",
};

async function Screen({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const errorKey = typeof params.error === "string" ? params.error : "";
  const connected = params.connected === "1";
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="수집"
        title="메일에서 가져오기"
        description="Findy, Green, BizReach, LAPRAS, doda, マイナビ転職, Forkwell, Wantedly 알림을 스카우트와 공고로 바꿉니다. 같은 메일을 다시 가져와도 중복되지 않습니다."
      />
      <ImportPanel
        status={gmailStatus()}
        banner={connected ? "Gmail을 연결했습니다. 메일은 읽기만 하며, 토큰은 이 컴퓨터에 있습니다." : undefined}
        error={errors[errorKey]}
      />
    </div>
  );
}

export const metadata = { title: "메일 가져오기" };

export default function ImportPage({ searchParams }: PageProps<"/import">) {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}
