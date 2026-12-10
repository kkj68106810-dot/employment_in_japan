import { execSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const dir = mkdtempSync(path.join(tmpdir(), "koho-import-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;

execSync("npx prisma migrate deploy", {
  cwd: root,
  env: process.env,
  stdio: "pipe",
});

const { importPastedRaw } = await import("./run-import");
const { prisma } = await import("../prisma-client");

describe("pasted mail import", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("writes a scout and a posting once, then skips the same mail", async () => {
    const raw = readFileSync(path.join(root, "src/lib/ingest/fixtures/findy-scout.txt"), "utf8");
    const first = await importPastedRaw(raw);
    expect(first.createdPostings).toBe(1);
    expect(first.createdScouts).toBe(1);
    const posting = first.rows.find((row) => row.kind === "posting" && row.status === "created");
    expect(posting?.fitScore).toBeGreaterThan(50);
    expect(posting?.href).toMatch(/^\/postings\//);

    const second = await importPastedRaw(raw);
    expect(second.createdPostings).toBe(0);
    expect(second.createdScouts).toBe(0);
    expect(second.rows.some((row) => row.reason === "이미 가져온 메일")).toBe(true);
    expect(await prisma.posting.count({ where: { company: { name: "株式会社Fixture Harbor" } } })).toBe(1);
    expect(await prisma.scout.count({ where: { senderName: "Fixture Recruiter" } })).toBe(1);
  });

  it("does not create a second posting when another mail links to the same URL", async () => {
    const first = readFileSync(path.join(root, "src/lib/ingest/fixtures/green-digest.txt"), "utf8");
    const before = await prisma.posting.count();
    const created = await importPastedRaw(first);
    expect(created.createdPostings).toBe(2);
    expect(created.createdScouts).toBe(0);

    const duplicate = first.replace("Subject: 【Green】あなたに合いそうな求人", "Subject: 【Green】同じ求人の再送");
    const again = await importPastedRaw(duplicate);
    expect(again.createdPostings).toBe(0);
    expect(again.rows.filter((row) => row.reason === "같은 공고 URL")).toHaveLength(2);
    expect(await prisma.posting.count()).toBe(before + 2);
  });
});
