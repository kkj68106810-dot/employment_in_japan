import { Suspense } from "react";
import { createScout } from "@/lib/actions";
import { toDateInput } from "@/lib/format";
import { loadCompanies } from "@/lib/loaders";
import { ScoutForm } from "@/components/scouts/scout-form";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";

async function NewScout() {
  const companies = await loadCompanies();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader kicker="스카우트" title="스카우트 기록" description="받은 날짜를 기준으로 3일이 지나면 미회신 항목이 강조됩니다." />
      <ScoutForm action={createScout} companies={companies} submitLabel="기록 저장" initial={{ receivedAt: toDateInput(new Date()) }} />
    </div>
  );
}

export const metadata = { title: "스카우트 추가" };

export default function NewScoutPage() {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <NewScout />
    </Suspense>
  );
}
