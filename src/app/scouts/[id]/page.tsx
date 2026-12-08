import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updateScout } from "@/lib/actions";
import { senderKindLabel, sourceLabel } from "@/lib/constants";
import { loadCompanies, loadScout } from "@/lib/loaders";
import { DeleteScout } from "@/components/scouts/delete-scout";
import { ScoutForm } from "@/components/scouts/scout-form";
import { PageHeader } from "@/components/ui/page-header";
import { RouteSkeleton } from "@/components/ui/route-skeleton";

async function ScoutDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [scout, companies] = await Promise.all([loadScout(id), loadCompanies()]);
  if (!scout) notFound();
  const update = updateScout.bind(null, scout.id);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker={sourceLabel(scout.source)}
        title={scout.senderName}
        description={`${senderKindLabel(scout.senderKind)} · ${scout.receivedLabel} · ${scout.companyName ?? "회사 미연결"}`}
        action={<DeleteScout id={scout.id} />}
      />
      {scout.stale ? (
        <p className="mb-4 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-800 dark:text-rose-100">
          받은 지 3일이 넘도록 회신이 없습니다.
        </p>
      ) : null}
      <ScoutForm
        action={update}
        companies={companies}
        submitLabel="변경 저장"
        initial={{
          source: scout.source,
          senderName: scout.senderName,
          senderKind: scout.senderKind,
          companyId: scout.companyId,
          receivedAt: scout.receivedAt,
          summary: scout.summary,
          replied: scout.replied,
          repliedAt: scout.repliedAt,
        }}
      />
    </div>
  );
}

export const metadata = { title: "스카우트 상세" };

export default function ScoutDetailPage({ params }: PageProps<"/scouts/[id]">) {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <ScoutDetail params={params} />
    </Suspense>
  );
}
