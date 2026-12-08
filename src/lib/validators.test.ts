import { describe, expect, it } from "vitest";
import { parsePostingForm, parseScoutForm } from "@/lib/validators";

function postingForm(overrides: Record<string, string> = {}) {
  const form = new FormData();
  const values: Record<string, string> = {
    companyName: "Example Cloud",
    position: "Backend Engineer",
    url: "https://example.com/jobs/1",
    source: "FINDY",
    salaryMin: "500",
    salaryMax: "700",
    remoteDays: "3",
    companyType: "INHOUSE",
    housingAllowance: "YES",
    location: "Tokyo",
    techStack: "TypeScript, Go",
    notes: "",
    stage: "INTEREST",
    ...overrides,
  };
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
}

describe("parsePostingForm", () => {
  it("accepts a complete posting", () => {
    const result = parsePostingForm(postingForm());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.techStack).toBe("TypeScript, Go");
      expect(result.data.salaryMin).toBe(500);
      expect(result.data.remoteDays).toBe(3);
    }
  });

  it("allows an empty salary and zero remote days", () => {
    const result = parsePostingForm(postingForm({ salaryMin: "", salaryMax: "", remoteDays: "0", url: "" }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.salaryMin).toBeNull();
      expect(result.data.remoteDays).toBe(0);
      expect(result.data.url).toBe("");
    }
  });

  it("rejects a missing company, a bad url, and an inverted salary", () => {
    const result = parsePostingForm(
      postingForm({ companyName: "  ", url: "findy.jp/job", salaryMin: "800", salaryMax: "600" }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.companyName).toBeTruthy();
      expect(result.fieldErrors.url).toBeTruthy();
      expect(result.fieldErrors.salaryMax).toBeTruthy();
    }
  });
});

describe("parseScoutForm", () => {
  const today = new Date("2026-12-08T12:00:00.000Z");

  it("defaults the reply date to today when replied is checked", () => {
    const form = new FormData();
    form.set("source", "GREEN");
    form.set("senderName", "Alex Example");
    form.set("senderKind", "RECRUITER");
    form.set("receivedAt", "2026-12-01");
    form.set("summary", "가짜 스카우트");
    form.set("replied", "on");
    const result = parseScoutForm(form, today);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.replied).toBe(true);
      expect(result.data.repliedAt?.toISOString()).toBe(today.toISOString());
      expect(result.data.companyId).toBeNull();
    }
  });

  it("clears the reply date when not replied", () => {
    const form = new FormData();
    form.set("source", "GREEN");
    form.set("senderName", "Alex Example");
    form.set("senderKind", "AGENT");
    form.set("receivedAt", "2026-12-01");
    form.set("summary", "가짜 스카우트");
    form.set("repliedAt", "2026-12-02");
    const result = parseScoutForm(form, today);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.replied).toBe(false);
      expect(result.data.repliedAt).toBeNull();
    }
  });
});
