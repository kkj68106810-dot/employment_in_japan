import { describe, expect, it } from "vitest";
import { applyPostingQuery, parsePostingQuery, type PostingListItem } from "@/lib/posting-query";

function item(overrides: Partial<PostingListItem> & Pick<PostingListItem, "companyName" | "fit">): PostingListItem {
  return {
    position: "엔지니어",
    techStack: null,
    location: "서울",
    notes: null,
    companyType: "IN_HOUSE",
    stage: "INTEREST",
    sourceSite: "FINDY",
    salaryMinMan: 600,
    salaryMaxMan: 700,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const rows = [
  item({ companyName: "Low", fit: { total: 40 }, updatedAt: "2026-03-01T00:00:00.000Z", stage: "APPLIED" }),
  item({
    companyName: "High",
    fit: { total: 90 },
    updatedAt: "2026-01-02T00:00:00.000Z",
    sourceSite: "GREEN",
    salaryMinMan: null,
    salaryMaxMan: null,
  }),
  item({
    companyName: "Mid",
    fit: { total: 70 },
    updatedAt: "2026-02-01T00:00:00.000Z",
    salaryMinMan: 800,
    salaryMaxMan: 900,
    techStack: "Vue",
  }),
];

describe("posting filters", () => {
  it("sorts by fit score and drops postings under the minimum", () => {
    const sorted = applyPostingQuery(rows, parsePostingQuery({ sort: "score", minScore: "50" }));
    expect(sorted.map((row) => row.companyName)).toEqual(["High", "Mid"]);
  });

  it("sorts salary descending and keeps unknown salaries last", () => {
    const sorted = applyPostingQuery(rows, parsePostingQuery({ sort: "salary" }));
    expect(sorted.map((row) => row.companyName)).toEqual(["Mid", "Low", "High"]);
  });

  it("matches company text and source labels", () => {
    expect(applyPostingQuery(rows, parsePostingQuery({ q: "vue" })).map((row) => row.companyName)).toEqual(["Mid"]);
    expect(applyPostingQuery(rows, parsePostingQuery({ q: "Green" })).map((row) => row.companyName)).toEqual([
      "High",
    ]);
  });

  it("ignores an unknown sort and filters by stage", () => {
    const query = parsePostingQuery({ sort: "nope", stage: "APPLIED" });
    expect(query.sort).toBe("score");
    expect(applyPostingQuery(rows, query).map((row) => row.companyName)).toEqual(["Low"]);
  });
});
