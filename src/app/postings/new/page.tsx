import { createPosting } from "@/lib/actions";
import { PostingForm } from "@/components/postings/posting-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "공고 추가" };

export default function NewPostingPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="공고"
        title="공고 추가"
        description="주소를 붙여 넣으면 칸을 채워 줍니다. 저장하기 전에는 기록되지 않고, 저장하면 적합도와 단계 이력이 남습니다."
      />
      <PostingForm action={createPosting} submitLabel="공고 저장" autofill />
    </div>
  );
}
