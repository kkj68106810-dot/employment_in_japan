import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { normalizePostingUrl } from "@/lib/extract/source-from-url";
import { parseRawMail } from "@/lib/ingest/mail";
import { messageKeyFor } from "@/lib/ingest/message-key";
import { parseMail } from "@/lib/ingest/parse-mail";
import { planNotice, type ExistingIndex } from "@/lib/ingest/plan";

function empty(): ExistingIndex {
  return { messageKeys: new Set(), urls: new Set(), titles: new Set() };
}

function parsed(name: string) {
  const raw = readFileSync(path.join(process.cwd(), "src/lib/ingest/fixtures", name), "utf8");
  const mail = parseRawMail(raw);
  return { mail, notice: parseMail(mail) };
}

describe("import plan", () => {
  it("skips a message key that was already imported", () => {
    const { mail, notice } = parsed("findy-scout.txt");
    const key = messageKeyFor(mail, "paste");
    const first = planNotice(notice, key, empty());
    expect(first.skipMessage).toBe(false);
    expect(first.jobs).toHaveLength(1);
    expect(first.createScout).toBe(true);

    const again = planNotice(notice, key, { ...empty(), messageKeys: new Set([key]) });
    expect(again.skipMessage).toBe(true);
    expect(again.jobs).toHaveLength(0);
    expect(again.skipped[0]?.reason).toBe("이미 가져온 메일");
  });

  it("skips a posting with the same URL but still plans the scout", () => {
    const { notice } = parsed("findy-scout.txt");
    const url = normalizePostingUrl(notice.jobs[0]?.url ?? "");
    const plan = planNotice(notice, "paste:other", { ...empty(), urls: new Set([url]) });
    expect(plan.jobs).toHaveLength(0);
    expect(plan.createScout).toBe(true);
    expect(plan.skipped[0]?.reason).toBe("같은 공고 URL");
  });

  it("skips the same company and position when the URL differs", () => {
    const { notice } = parsed("forkwell-scout.txt");
    const title = planNotice(notice, "paste:1", empty()).claimedTitles[0];
    expect(title).toBeTruthy();
    const plan = planNotice(notice, "paste:2", { ...empty(), titles: new Set([title]) });
    expect(plan.jobs).toHaveLength(0);
    expect(plan.skipped[0]?.reason).toBe("같은 회사와 포지션");
  });

  it("does not collapse two hidden BizReach companies that only share a title", () => {
    const { notice } = parsed("bizreach-scout.txt");
    const first = planNotice(notice, "paste:a", empty());
    expect(first.claimedTitles).toHaveLength(0);
    const second = planNotice(notice, "paste:b", { ...empty(), titles: new Set(first.claimedTitles) });
    expect(second.jobs).toHaveLength(1);
  });

  it("keeps both jobs in one digest", () => {
    const { notice } = parsed("green-digest.txt");
    const plan = planNotice(notice, "paste:green", empty());
    expect(plan.jobs).toHaveLength(2);
    expect(plan.createScout).toBe(false);
    expect(new Set(plan.claimedUrls).size).toBe(2);
  });
});
