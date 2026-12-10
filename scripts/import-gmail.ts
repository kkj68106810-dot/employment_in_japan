import { loadEnvFile } from "./load-env";

loadEnvFile();

async function main() {
  const { importFromGmailAccount } = await import("../src/lib/ingest/run-import");
  const { prisma } = await import("../src/lib/prisma-client");
  try {
    const report = await importFromGmailAccount();
    console.log(`공고 ${report.createdPostings} · 스카우트 ${report.createdScouts} · 건너뜀 ${report.skipped}`);
    if (report.notice) console.log(report.notice);
    for (const row of report.rows) {
      const head = row.status === "created" ? "추가" : "건너뜀";
      const fit = row.fitScore == null ? "" : ` · 적합도 ${row.fitScore}`;
      const reason = row.reason ? ` · ${row.reason}` : "";
      console.log(`${head} · ${row.kind} · ${row.title}${row.detail ? ` · ${row.detail}` : ""}${fit}${reason}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "가져오기에 실패했습니다.");
  process.exit(1);
});
