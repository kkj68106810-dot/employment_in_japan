import { describe, expect, it } from "vitest";
import { fitCriteria } from "@/config/fit-criteria";
import {
  type CriterionId,
  type FitInput,
  type FitScore,
  scorePosting,
} from "@/lib/fit-score";

const perfect: FitInput = {
  salaryMinMan: 600,
  salaryMaxMan: 800,
  remoteDays: 4,
  companyType: "IN_HOUSE",
  housingAllowance: "YES",
  location: "東京都港区",
};

function score(overrides: Partial<FitInput> = {}, criteria = fitCriteria): FitScore {
  return scorePosting({ ...perfect, ...overrides }, criteria);
}

function byId(result: FitScore, id: CriterionId) {
  const found = result.criteria.find((item) => item.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

describe("phase 1 fit criteria", () => {
  it("encodes salary, remote, company type, housing, and Tokyo", () => {
    expect(fitCriteria.salary.targetManYen).toBe(500);
    expect(fitCriteria.salary.nearMissManYen).toBe(450);
    expect(fitCriteria.remote.minDays).toBe(3);
    expect(fitCriteria.remote.maxDays).toBe(4);
    expect(fitCriteria.companyType.preferred).toBe("IN_HOUSE");
    expect(fitCriteria.companyType.avoided).toBe("SES");
    expect(fitCriteria.location.tokens).toEqual(expect.arrayContaining(["tokyo", "도쿄", "東京"]));
  });

  it("scores a fully matching posting at 100", () => {
    const result = score();
    expect(result.total).toBe(100);
    expect(result.max).toBe(100);
    expect(result.criteria.map((item) => item.status)).toEqual([
      "match",
      "match",
      "match",
      "match",
      "match",
    ]);
  });
});

describe("salary", () => {
  it("matches when the ceiling is exactly 500万円", () => {
    expect(byId(score({ salaryMinMan: 400, salaryMaxMan: 500 }), "salary")).toMatchObject({
      status: "match",
      points: 30,
    });
  });

  it("matches a minimum-only salary at the target", () => {
    expect(byId(score({ salaryMinMan: 500, salaryMaxMan: null }), "salary").status).toBe("match");
  });

  it("gives partial credit in the near-miss band and misses below it", () => {
    expect(byId(score({ salaryMinMan: null, salaryMaxMan: 499 }), "salary")).toMatchObject({
      status: "partial",
      points: 15,
    });
    expect(byId(score({ salaryMinMan: 450, salaryMaxMan: 450 }), "salary").status).toBe("partial");
    expect(byId(score({ salaryMinMan: 449, salaryMaxMan: null }), "salary")).toMatchObject({
      status: "miss",
      points: 0,
    });
  });

  it("treats a missing salary as unknown", () => {
    expect(byId(score({ salaryMinMan: null, salaryMaxMan: null }), "salary")).toMatchObject({
      status: "unknown",
      points: 0,
    });
  });
});

describe("remote days", () => {
  it("matches 3 or 4 days, partially scores fuller remote, and misses fewer days", () => {
    expect(byId(score({ remoteDays: 3 }), "remote")).toMatchObject({ status: "match", points: 25 });
    expect(byId(score({ remoteDays: 4 }), "remote").status).toBe("match");
    expect(byId(score({ remoteDays: 5 }), "remote")).toMatchObject({ status: "partial", points: 12 });
    expect(byId(score({ remoteDays: 2 }), "remote")).toMatchObject({ status: "miss", points: 0 });
    expect(byId(score({ remoteDays: 0 }), "remote").status).toBe("miss");
  });

  it("treats a missing or fractional remote value as unknown", () => {
    expect(byId(score({ remoteDays: null }), "remote").status).toBe("unknown");
    expect(byId(score({ remoteDays: 3.5 }), "remote").status).toBe("unknown");
  });
});

describe("company type, housing, and location", () => {
  it("prefers 自社開発 over neutral types and over SES", () => {
    const inHouse = byId(score({ companyType: "IN_HOUSE" }), "companyType");
    const contract = byId(score({ companyType: "CONTRACT" }), "companyType");
    const other = byId(score({ companyType: "OTHER" }), "companyType");
    const ses = byId(score({ companyType: "SES" }), "companyType");
    expect(inHouse).toMatchObject({ status: "match", points: 25, detail: expect.stringContaining("自社開発") });
    expect(contract).toMatchObject({ status: "partial", points: 10 });
    expect(other).toMatchObject({ status: "partial", points: 10 });
    expect(ses).toMatchObject({ status: "miss", points: 0, detail: expect.stringContaining("SES") });
    expect(inHouse.points).toBeGreaterThan(contract.points);
    expect(contract.points).toBeGreaterThan(ses.points);
  });

  it("treats a missing company type as unknown", () => {
    expect(byId(score({ companyType: null }), "companyType").status).toBe("unknown");
  });

  it("adds housing allowance only when it is confirmed", () => {
    expect(byId(score({ housingAllowance: "YES" }), "housing")).toMatchObject({
      status: "match",
      points: 10,
    });
    expect(byId(score({ housingAllowance: "NO" }), "housing")).toMatchObject({ status: "miss", points: 0 });
    expect(byId(score({ housingAllowance: "UNKNOWN" }), "housing").status).toBe("unknown");
  });

  it("matches Tokyo in English, Korean, and Japanese and misses other cities", () => {
    for (const location of ["Tokyo", "tokyo", "도쿄", "東京都渋谷区", "Remote (Tokyo based)"]) {
      expect(byId(score({ location }), "location").status).toBe("match");
    }
    expect(byId(score({ location: "Osaka" }), "location").status).toBe("miss");
    expect(byId(score({ location: "오사카" }), "location").status).toBe("miss");
    expect(byId(score({ location: "大阪府大阪市" }), "location").status).toBe("miss");
    expect(byId(score({ location: "   " }), "location").status).toBe("unknown");
    expect(byId(score({ location: null }), "location").status).toBe("unknown");
  });
});

describe("comparisons and config overrides", () => {
  it("ranks the preferred posting above each missed criterion", () => {
    const baseline = score().total;
    expect(baseline).toBeGreaterThan(score({ salaryMaxMan: 400, salaryMinMan: 300 }).total);
    expect(baseline).toBeGreaterThan(score({ remoteDays: 1 }).total);
    expect(baseline).toBeGreaterThan(score({ companyType: "SES" }).total);
    expect(baseline).toBeGreaterThan(score({ housingAllowance: "NO" }).total);
    expect(baseline).toBeGreaterThan(score({ location: "Osaka" }).total);
  });

  it("reads thresholds and weights from the criteria argument", () => {
    const stricter = {
      ...fitCriteria,
      salary: { ...fitCriteria.salary, targetManYen: 900, nearMissManYen: 800 },
      housing: { matchPoints: 40 },
    };
    const result = score(undefined, stricter);
    expect(byId(result, "salary")).toMatchObject({ status: "partial", points: 15 });
    expect(byId(result, "housing").points).toBe(40);
    expect(result.max).toBe(130);
  });
});
