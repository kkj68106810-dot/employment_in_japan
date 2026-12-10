import { describe, expect, it } from "vitest";
import { extractJobPage, extractJobText } from "@/lib/extract/job-page";

const jsonLd = `<!doctype html>
<html><head>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "JobPosting",
  "title": "Backend Engineer",
  "description": "<p>自社開発. 住宅手当あり. 週3リモート. TypeScript and Go.</p>",
  "hiringOrganization": { "@type": "Organization", "name": "Fixture Harbor" },
  "jobLocation": { "@type": "Place", "address": { "@type": "PostalAddress", "addressRegion": "東京都", "addressLocality": "港区" } },
  "baseSalary": { "@type": "MonetaryAmount", "currency": "JPY", "value": { "@type": "QuantitativeValue", "minValue": 6000000, "maxValue": 9000000, "unitText": "YEAR" } },
  "employmentType": "FULL_TIME"
}
</script>
</head><body><p>login chrome</p></body></html>`;

const openGraph = `<!doctype html><head>
<meta property="og:title" content="Backend Engineer / Fixture Harbor" />
<meta property="og:description" content="年収600万円〜800万円 東京都渋谷区 週4リモート 自社開発" />
<meta property="og:site_name" content="Green" />
</head><body><p>詳細はログイン後</p></body>`;

const loginWall = `<!doctype html><head><title>ログイン | BizReach</title></head>
<body><h1>ログイン</h1><p>会員登録してはじめる</p><a href="/sign_in">サインイン</a></body>`;

describe("job page extraction", () => {
  it("prefers JSON-LD JobPosting, including yen amounts converted to 万円", () => {
    const result = extractJobPage(jsonLd, "https://example.com/jobs/fixture");
    expect(result.loginWall).toBe(false);
    expect(result.via).toBe("JSON-LD");
    expect(result.patch.companyName).toBe("Fixture Harbor");
    expect(result.patch.position).toBe("Backend Engineer");
    expect(result.patch.salaryMin).toBe(600);
    expect(result.patch.salaryMax).toBe(900);
    expect(result.patch.location).toBe("東京都 港区");
    expect(result.patch.remoteDays).toBe(3);
    expect(result.patch.companyType).toBe("INHOUSE");
    expect(result.patch.housingAllowance).toBe("YES");
    expect(result.patch.notes).toContain("正社員");
  });

  it("collapses a repeated locality from JSON-LD", () => {
    const html = `<script type="application/ld+json">{"@type":"JobPosting","title":"Engineer","hiringOrganization":{"name":"Fixture"},"jobLocation":{"address":{"addressRegion":"Tokyo","addressLocality":"Tokyo"}}}</script>`;
    expect(extractJobPage(html, "https://japan-dev.com/jobs/fixture").patch.location).toBe("Tokyo");
  });

  it("uses Open Graph when JSON-LD is absent and ignores the board name", () => {
    const result = extractJobPage(openGraph, "https://www.green-japan.com/job/fixture");
    expect(result.via).toBe("Open Graph");
    expect(result.patch.position).toBe("Backend Engineer");
    expect(result.patch.companyName).toBe("Fixture Harbor");
    expect(result.patch.source).toBe("GREEN");
    expect(result.patch.salaryMin).toBe(600);
    expect(result.patch.remoteDays).toBe(4);
  });

  it("reports a login wall instead of inventing a posting", () => {
    const result = extractJobPage(loginWall, "https://www.bizreach.jp/login");
    expect(result.loginWall).toBe(true);
    expect(result.patch.companyName).toBeUndefined();
    expect(result.patch.source).toBe("BIZREACH");
  });

  it("reads the same signals from pasted page text", () => {
    const result = extractJobText(
      ["会社名: 株式会社Fixture Harbor", "職種: バックエンドエンジニア", "年収: 600万円〜800万円", "勤務地: 東京都渋谷区", "週3リモート", "自社開発", "住宅手当あり"].join("\n"),
      "https://findy-code.io/jobs/fixture",
    );
    expect(result.via).toBe("붙여넣은 글");
    expect(result.patch.companyName).toBe("株式会社Fixture Harbor");
    expect(result.patch.position).toBe("バックエンドエンジニア");
    expect(result.patch.salaryMin).toBe(600);
    expect(result.patch.source).toBe("FINDY");
    expect(result.patch.housingAllowance).toBe("YES");
    expect(result.salaryKnown).toBe(true);
  });
});
