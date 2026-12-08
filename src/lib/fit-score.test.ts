import { describe, expect, it } from "vitest";
import { FIT_CRITERIA, maxFitScore, type FitCriteria } from "@/lib/fit-criteria";
import { fitHeadline, scoreFit, type FitInput } from "@/lib/fit-score";

const perfect: FitInput = {
  salaryMin: 600,
  salaryMax: 800,
  remoteDays: 4,
  companyType: "INHOUSE",
  housingAllowance: "YES",
  location: "東京都渋谷区",
};

function criterion(input: FitInput, id: string, criteria: FitCriteria = FIT_CRITERIA) {
  const row = scoreFit(input, criteria).criteria.find((item) => item.id === id);
  if (!row) throw new Error(`missing ${id}`);
  return row;
}

describe("fit score", () => {
  it("sums the default match points to 100", () => {
    expect(maxFitScore()).toBe(100);
    expect(scoreFit(perfect).score).toBe(100);
    expect(scoreFit(perfect).maxScore).toBe(100);
    expect(fitHeadline(scoreFit(perfect))).toBe("기준 모두 일치");
  });

  it("reports every criterion with a status and a reason", () => {
    const result = scoreFit(perfect);
    expect(result.criteria.map((row) => row.id)).toEqual([
      "salary",
      "remote",
      "companyType",
      "housing",
      "location",
    ]);
    for (const row of result.criteria) {
      expect(row.status).toBe("match");
      expect(row.reason.length).toBeGreaterThan(0);
      expect(row.earned).toBe(row.maxPoints);
    }
  });

  it("treats a floor at the target as a salary match, including an open upper bound", () => {
    expect(criterion({ ...perfect, salaryMin: 500, salaryMax: 500 }, "salary").status).toBe("match");
    expect(criterion({ ...perfect, salaryMin: 500, salaryMax: null }, "salary")).toMatchObject({
      status: "match",
      earned: 30,
    });
  });

  it("gives partial salary points when the range straddles, nears, or is incomplete", () => {
    expect(criterion({ ...perfect, salaryMin: 400, salaryMax: 600 }, "salary")).toMatchObject({
      status: "partial",
      earned: FIT_CRITERIA.salary.straddlePoints,
    });
    expect(criterion({ ...perfect, salaryMin: 420, salaryMax: 480 }, "salary")).toMatchObject({
      status: "partial",
      earned: FIT_CRITERIA.salary.nearPoints,
    });
    expect(criterion({ ...perfect, salaryMin: 420, salaryMax: null }, "salary")).toMatchObject({
      status: "partial",
      earned: FIT_CRITERIA.salary.openUpperPoints,
    });
    expect(criterion({ ...perfect, salaryMin: null, salaryMax: 700 }, "salary")).toMatchObject({
      status: "partial",
      earned: FIT_CRITERIA.salary.maxOnlyPoints,
    });
    expect(criterion({ ...perfect, salaryMin: null, salaryMax: 470 }, "salary").status).toBe("partial");
  });

  it("misses salaries that stay below the near-miss floor", () => {
    expect(criterion({ ...perfect, salaryMin: 300, salaryMax: 400 }, "salary")).toMatchObject({
      status: "miss",
      earned: 0,
    });
    expect(criterion({ ...perfect, salaryMin: 300, salaryMax: null }, "salary").status).toBe("miss");
    expect(criterion({ ...perfect, salaryMin: null, salaryMax: 400 }, "salary").status).toBe("miss");
  });

  it("leaves salary unknown when it is missing or inverted", () => {
    expect(criterion({ ...perfect, salaryMin: null, salaryMax: null }, "salary").status).toBe("unknown");
    expect(criterion({ ...perfect, salaryMin: 800, salaryMax: 600 }, "salary").status).toBe("unknown");
  });

  it("scores remote days as match, partial, miss, or unknown", () => {
    expect(criterion({ ...perfect, remoteDays: 3 }, "remote").status).toBe("match");
    expect(criterion({ ...perfect, remoteDays: 4 }, "remote").status).toBe("match");
    expect(criterion({ ...perfect, remoteDays: 2 }, "remote")).toMatchObject({
      status: "partial",
      earned: FIT_CRITERIA.remote.partialPoints,
    });
    expect(criterion({ ...perfect, remoteDays: 5 }, "remote").status).toBe("partial");
    expect(criterion({ ...perfect, remoteDays: 0 }, "remote")).toMatchObject({ status: "miss", earned: 0 });
    expect(criterion({ ...perfect, remoteDays: 1 }, "remote").status).toBe("miss");
    expect(criterion({ ...perfect, remoteDays: null }, "remote").status).toBe("unknown");
  });

  it("prefers 自社開発, discounts 受託 and other, and gives SES nothing", () => {
    expect(criterion(perfect, "companyType")).toMatchObject({ status: "match", earned: 20, reason: "自社開発" });
    expect(criterion({ ...perfect, companyType: "CONTRACT" }, "companyType")).toMatchObject({
      status: "partial",
      earned: 11,
      reason: "受託",
    });
    expect(criterion({ ...perfect, companyType: "OTHER" }, "companyType")).toMatchObject({
      status: "partial",
      earned: 7,
    });
    expect(criterion({ ...perfect, companyType: "SES" }, "companyType")).toMatchObject({
      status: "miss",
      earned: 0,
    });
    expect(criterion({ ...perfect, companyType: "" }, "companyType").status).toBe("unknown");
  });

  it("treats housing allowance as a bonus, not as filled-in information", () => {
    expect(criterion(perfect, "housing")).toMatchObject({ status: "match", earned: 10 });
    expect(criterion({ ...perfect, housingAllowance: "NO" }, "housing")).toMatchObject({
      status: "miss",
      earned: 0,
    });
    expect(criterion({ ...perfect, housingAllowance: "UNKNOWN" }, "housing").status).toBe("unknown");
  });

  it("matches Tokyo wording, partial-scores full remote, and misses other cities", () => {
    expect(criterion({ ...perfect, location: "Tokyo" }, "location").status).toBe("match");
    expect(criterion({ ...perfect, location: "도쿄 시부야" }, "location").status).toBe("match");
    expect(criterion({ ...perfect, location: "Shibuya" }, "location").status).toBe("match");
    expect(criterion({ ...perfect, location: "Full Remote" }, "location")).toMatchObject({
      status: "partial",
      earned: FIT_CRITERIA.location.remoteOnlyPoints,
    });
    expect(criterion({ ...perfect, location: "フルリモート" }, "location").status).toBe("partial");
    expect(criterion({ ...perfect, location: "大阪府" }, "location").status).toBe("miss");
    expect(criterion({ ...perfect, location: "大阪（フルリモート）" }, "location").status).toBe("miss");
    expect(criterion({ ...perfect, location: "Yokohama" }, "location").status).toBe("miss");
    expect(criterion({ ...perfect, location: "   " }, "location").status).toBe("unknown");
    expect(criterion({ ...perfect, location: "東京都（フルリモート可）" }, "location").status).toBe("match");
  });

  it("reads thresholds from the criteria argument", () => {
    const stricter = {
      ...FIT_CRITERIA,
      salary: {
        ...FIT_CRITERIA.salary,
        targetManYen: 900,
        nearMissFloorManYen: 850,
        openUpperPartialFloorManYen: 800,
      },
      remote: {
        ...FIT_CRITERIA.remote,
        preferredDays: [5],
        partialDays: [4],
      },
    };
    const salary = criterion({ ...perfect, salaryMin: 600, salaryMax: 800 }, "salary", stricter);
    const remote = criterion(perfect, "remote", stricter);
    expect(salary.status).toBe("miss");
    expect(remote).toMatchObject({ status: "partial", earned: stricter.remote.partialPoints });
    expect(scoreFit(perfect, stricter).score).toBeLessThan(100);
  });

  it("keeps a low-fit SES posting well under an in-house Tokyo posting", () => {
    const ses = scoreFit({
      salaryMin: 350,
      salaryMax: 400,
      remoteDays: 0,
      companyType: "SES",
      housingAllowance: "NO",
      location: "東京",
    });
    expect(ses.score).toBe(FIT_CRITERIA.location.matchPoints);
    expect(ses.score).toBeLessThan(scoreFit(perfect).score);
  });
});
