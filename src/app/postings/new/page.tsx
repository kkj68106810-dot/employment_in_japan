import { createPosting } from "@/lib/actions";
import { PostingForm } from "@/components/postings/posting-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "공고 추가" };

export default function NewPostingPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader kicker="공고" title="공고 추가" description="저장하면 적합도가 바로 계산되고, 선택한 단계로 이력이 남습니다." />
      <PostingForm action={createPosting} submitLabel="공고 저장" />
    </div>
  );
}
