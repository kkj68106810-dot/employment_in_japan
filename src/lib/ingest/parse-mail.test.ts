import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseRawMail } from "@/lib/ingest/mail";
import { parseMail } from "@/lib/ingest/parse-mail";
import type { ParsedNotice } from "@/lib/ingest/types";

const fixtureDir = path.join(process.cwd(), "src/lib/ingest/fixtures");

function notice(name: string): ParsedNotice {
  const raw = readFileSync(path.join(fixtureDir, name), "utf8");
  expect(raw).toContain("X-Koho-Fixture: synthetic");
  return parseMail(parseRawMail(raw));
}

function job(parsed: ParsedNotice, index = 0) {
  const found = parsed.jobs[index];
  if (!found) throw new Error(`missing job ${index}`);
  return found;
}

describe("mail fixtures", () => {
  it("marks every fixture file as synthetic", () => {
    const files = readdirSync(fixtureDir).filter((name) => name.endsWith(".txt"));
    expect(files.length).toBeGreaterThanOrEqual(8);
    for (const file of files) {
      expect(readFileSync(path.join(fixtureDir, file), "utf8")).toContain("X-Koho-Fixture: synthetic");
    }
  });

  it("parses a Findy scout into company, salary, remote, and the posting link", () => {
    const parsed = notice("findy-scout.txt");
    expect(parsed.parser).toBe("findy");
    expect(parsed.source).toBe("FINDY");
    expect(parsed.createScout).toBe(true);
    expect(parsed.senderName).toBe("Fixture Recruiter");
    const row = job(parsed);
    expect(row.companyName).toBe("株式会社Fixture Harbor");
    expect(row.position).toBe("バックエンドエンジニア");
    expect(row.salaryMin).toBe(600);
    expect(row.salaryMax).toBe(900);
    expect(row.remoteDays).toBe(3);
    expect(row.location).toBe("東京都港区");
    expect(row.companyType).toBe("INHOUSE");
    expect(row.housingAllowance).toBe("YES");
    expect(row.url).toBe("https://findy-code.io/matches/fixture-harbor-1");
    expect(row.techStack).toContain("Go");
  });

  it("parses a Green digest into two different jobs and no scout", () => {
    const parsed = notice("green-digest.txt");
    expect(parsed.parser).toBe("green");
    expect(parsed.createScout).toBe(false);
    expect(parsed.jobs).toHaveLength(2);
    expect(job(parsed, 0)).toMatchObject({
      companyName: "株式会社Fixture Lantern",
      position: "サーバーサイドエンジニア",
      salaryMin: 700,
      salaryMax: 1000,
      remoteDays: 4,
      companyType: "INHOUSE",
      housingAllowance: "YES",
    });
    expect(job(parsed, 1)).toMatchObject({
      companyName: "Fixture Gate合同会社",
      position: "フロントエンドエンジニア",
      salaryMin: 400,
      salaryMax: 480,
      companyType: "SES",
      location: "大阪府大阪市",
    });
  });

  it("keeps a hidden BizReach company and the headhunter name", () => {
    const parsed = notice("bizreach-scout.txt");
    expect(parsed.parser).toBe("bizreach");
    expect(parsed.senderKind).toBe("AGENT");
    expect(parsed.senderName).toBe("Fixture Hunter");
    expect(parsed.createScout).toBe(true);
    expect(job(parsed)).toMatchObject({
      companyName: "非公開",
      position: "エンジニアリングマネージャー",
      salaryMin: 900,
      salaryMax: 1400,
      remoteDays: 2,
      location: "東京都千代田区",
      url: "https://www.bizreach.jp/job/view/fixture-em-1",
    });
    expect(job(parsed).notes).toContain("회사명");
  });

  it("parses LAPRAS, doda, マイナビ, Forkwell, and Wantedly fixtures", () => {
    const lapras = job(notice("lapras-scout.txt"));
    expect(lapras).toMatchObject({
      companyName: "株式会社Fixture North",
      position: "SRE",
      salaryMin: 800,
      salaryMax: null,
      remoteDays: 5,
      location: "フルリモート",
      companyType: "INHOUSE",
    });

    const doda = notice("doda-digest.txt");
    expect(doda.source).toBe("DODA");
    expect(doda.createScout).toBe(false);
    expect(job(doda, 0).companyType).toBe("CONTRACT");
    expect(job(doda, 0).remoteDays).toBe(3);
    expect(job(doda, 1)).toMatchObject({ salaryMin: 420, salaryMax: 540, location: "神奈川県横浜市" });

    const mynavi = job(notice("mynavi-digest.txt"));
    expect(notice("mynavi-digest.txt").source).toBe("MYNAVI");
    expect(mynavi).toMatchObject({
      companyName: "株式会社Fixture Maple",
      position: "モバイルエンジニア",
      salaryMin: 500,
      salaryMax: 700,
      housingAllowance: "NO",
    });
    expect(mynavi.remoteDays).toBeNull();
    expect(mynavi.techStack).toContain("Kotlin");

    expect(job(notice("forkwell-scout.txt"))).toMatchObject({
      companyName: "株式会社Fixture Brook",
      position: "プラットフォームエンジニア",
      salaryMin: 650,
      salaryMax: 850,
      remoteDays: 3,
      location: "東京都目黒区",
      companyType: "INHOUSE",
    });

    const wantedly = notice("wantedly-interest.txt");
    expect(wantedly.source).toBe("WANTEDLY");
    expect(wantedly.senderKind).toBe("COMPANY");
    expect(wantedly.createScout).toBe(true);
    expect(job(wantedly)).toMatchObject({
      companyName: "株式会社Fixture Elm",
      position: "プロダクトエンジニア",
      location: "東京",
      remoteDays: 5,
      url: "https://www.wantedly.com/projects/fixture-elm",
    });
  });

  it("falls back to subject, sender, and link instead of dropping odd mail", () => {
    const unstructured = notice("findy-unstructured.txt");
    expect(unstructured.parser).toBe("generic");
    expect(unstructured.source).toBe("FINDY");
    expect(unstructured.createScout).toBe(true);
    expect(unstructured.jobs).toHaveLength(0);

    const linked = notice("unknown-link.txt");
    expect(linked.parser).toBe("generic");
    expect(linked.source).toBe("OTHER");
    expect(linked.createScout).toBe(false);
    expect(job(linked)).toMatchObject({
      companyName: "Alex Fixture",
      position: "Backend role",
      url: "https://example.com/jobs/fixture-backend",
      salaryMin: 500,
      salaryMax: 650,
      remoteDays: 3,
      location: "東京都渋谷区",
    });
    expect(job(linked).notes).toContain("확인 필요");

    const note = notice("unknown-note.txt");
    expect(note.createScout).toBe(true);
    expect(note.jobs).toHaveLength(0);
    expect(note.senderName).toBe("Sam Fixture");
  });
});
