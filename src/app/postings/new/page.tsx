import { PageHeader } from "@/components/page-header";
import { PostingForm } from "@/components/posting-form";
import { emptyPostingForm } from "@/lib/form-values";

export const metadata = { title: "새 공고" };

export default function NewPostingPage() {
  return (
    <div>
      <PageHeader title="새 공고" description="저장하면 적합도를 다시 계산합니다. 점수는 데이터베이스에 넣지 않습니다." />
      <PostingForm values={emptyPostingForm} />
    </div>
  );
}
