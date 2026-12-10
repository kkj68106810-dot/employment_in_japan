import { describe, expect, it } from "vitest";
import { extractSignals } from "@/lib/extract/signals";

describe("extractSignals", () => {
  it("reads a 万円 range, weekly remote, tokyo ward, in-house work, and housing", () => {
    const signals = extractSignals("年収: 600万円〜900万円\n東京都港区（週3リモート）\n自社開発\n住宅手当あり\n正社員\nGo, TypeScript");
    expect(signals.salaryMin).toBe(600);
    expect(signals.salaryMax).toBe(900);
    expect(signals.remoteDays).toBe(3);
    expect(signals.location).toBe("東京都港区");
    expect(signals.companyType).toBe("INHOUSE");
    expect(signals.housingAllowance).toBe("YES");
    expect(signals.employment).toContain("正社員");
    expect(signals.techStack).toContain("Go");
    expect(signals.techStack).toContain("TypeScript");
  });

  it("converts monthly pay to annual 万円 and treats 客先常駐 as SES", () => {
    const signals = extractSignals("月給: 35万円〜45万円\n神奈川県横浜市\n客先常駐");
    expect(signals.salaryMin).toBe(420);
    expect(signals.salaryMax).toBe(540);
    expect(signals.location).toContain("横浜");
    expect(signals.companyType).toBe("SES");
  });

  it("keeps an open upper salary and full remote", () => {
    const signals = extractSignals("年収: 800万円以上\n勤務地: フルリモート\n自社サービス");
    expect(signals.salaryKnown).toBe(true);
    expect(signals.salaryMin).toBe(800);
    expect(signals.salaryMax).toBeNull();
    expect(signals.remoteDays).toBe(5);
    expect(signals.location).toBe("フルリモート");
    expect(signals.companyType).toBe("INHOUSE");
  });

  it("does not invent remote days from リモート可", () => {
    const signals = extractSignals("東京都新宿区\nリモート可\n住宅手当なし");
    expect(signals.remoteKnown).toBe(false);
    expect(signals.remoteDays).toBeNull();
    expect(signals.housingAllowance).toBe("NO");
  });

  it("flags a posting that mentions both 自社開発 and SES", () => {
    const signals = extractSignals("自社開発とSESの両方を記載");
    expect(signals.companyType).toBe("OTHER");
    expect(signals.notes).toContain("自社開発");
  });

  it("maps 週2出社 to three remote days", () => {
    expect(extractSignals("週2出社").remoteDays).toBe(3);
  });

  it("reads an English note that housing is not provided", () => {
    expect(extractSignals("We do not provide housing, but relocation is supported.").housingAllowance).toBe("NO");
  });
});
