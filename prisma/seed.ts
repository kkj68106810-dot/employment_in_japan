import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

type StageStep = { from: string | null; to: string; days: number };

async function posting(input: {
  companyId: string;
  position: string;
  url: string;
  source: string;
  salaryMin: number | null;
  salaryMax: number | null;
  remoteDays: number | null;
  techStack: string;
  notes: string;
  history: StageStep[];
}) {
  const stage = input.history[input.history.length - 1]?.to ?? "INTEREST";
  const created = await prisma.posting.create({
    data: {
      companyId: input.companyId,
      position: input.position,
      url: input.url,
      source: input.source,
      salaryMin: input.salaryMin,
      salaryMax: input.salaryMax,
      remoteDays: input.remoteDays,
      techStack: input.techStack,
      notes: input.notes,
      stage,
      createdAt: daysAgo(input.history[0]?.days ?? 1),
    },
  });
  await prisma.stageEvent.createMany({
    data: input.history.map((step) => ({
      postingId: created.id,
      fromStage: step.from,
      toStage: step.to,
      createdAt: daysAgo(step.days),
    })),
  });
}

async function main() {
  await prisma.stageEvent.deleteMany();
  await prisma.scout.deleteMany();
  await prisma.posting.deleteMany();
  await prisma.company.deleteMany();

  const example = await prisma.company.create({
    data: {
      name: "Example Cloud",
      nameKey: "example cloud",
      companyType: "INHOUSE",
      location: "東京都渋谷区",
      housingAllowance: "YES",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });
  const placeholder = await prisma.company.create({
    data: {
      name: "Placeholder Works",
      nameKey: "placeholder works",
      companyType: "INHOUSE",
      location: "東京",
      housingAllowance: "UNKNOWN",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });
  const fictional = await prisma.company.create({
    data: {
      name: "Fictional Labs",
      nameKey: "fictional labs",
      companyType: "INHOUSE",
      location: "フルリモート",
      housingAllowance: "YES",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });
  const demoSes = await prisma.company.create({
    data: {
      name: "Demo SES Partners",
      nameKey: "demo ses partners",
      companyType: "SES",
      location: "新宿",
      housingAllowance: "NO",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });
  const sample = await prisma.company.create({
    data: {
      name: "Sample Contract Studio",
      nameKey: "sample contract studio",
      companyType: "CONTRACT",
      location: "大阪市",
      housingAllowance: "NO",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });
  const northwind = await prisma.company.create({
    data: {
      name: "Northwind Mock",
      nameKey: "northwind mock",
      companyType: "OTHER",
      location: "Yokohama",
      housingAllowance: "YES",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });
  const kumo = await prisma.company.create({
    data: {
      name: "Kumo Example",
      nameKey: "kumo example",
      companyType: "INHOUSE",
      location: "目黒",
      housingAllowance: "YES",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });
  const paper = await prisma.company.create({
    data: {
      name: "Paper Tiger Staffing",
      nameKey: "paper tiger staffing",
      companyType: "SES",
      location: "東京",
      housingAllowance: "UNKNOWN",
      notes: "[가짜 예시] 실존 회사가 아닙니다.",
    },
  });

  const fake = "[가짜 예시] 데모용 공고입니다. 실제 채용과 무관합니다.";

  await posting({
    companyId: example.id,
    position: "Senior Full-Stack Engineer",
    url: "https://example.com/jobs/example-cloud",
    source: "FINDY",
    salaryMin: 600,
    salaryMax: 800,
    remoteDays: 4,
    techStack: "TypeScript, Next.js, AWS",
    notes: fake,
    history: [
      { from: null, to: "INTEREST", days: 21 },
      { from: "INTEREST", to: "APPLIED", days: 16 },
      { from: "APPLIED", to: "DOC_PASS", days: 9 },
      { from: "DOC_PASS", to: "FIRST_INTERVIEW", days: 3 },
    ],
  });

  await posting({
    companyId: placeholder.id,
    position: "Backend Engineer",
    url: "https://example.com/jobs/placeholder-works",
    source: "GREEN",
    salaryMin: 500,
    salaryMax: 650,
    remoteDays: 3,
    techStack: "Kotlin, Spring Boot",
    notes: fake,
    history: [
      { from: null, to: "INTEREST", days: 12 },
      { from: "INTEREST", to: "APPLIED", days: 5 },
    ],
  });

  await posting({
    companyId: fictional.id,
    position: "Product Engineer",
    url: "https://example.com/jobs/fictional-labs",
    source: "JAPANDEV",
    salaryMin: 550,
    salaryMax: 700,
    remoteDays: 5,
    techStack: "TypeScript, Vue",
    notes: fake,
    history: [
      { from: null, to: "INTEREST", days: 18 },
      { from: "INTEREST", to: "APPLIED", days: 11 },
      { from: "APPLIED", to: "DOC_PASS", days: 4 },
    ],
  });

  await posting({
    companyId: demoSes.id,
    position: "Java Engineer",
    url: "https://example.com/jobs/demo-ses",
    source: "DODA",
    salaryMin: 450,
    salaryMax: 550,
    remoteDays: 2,
    techStack: "Java, Spring Boot",
    notes: fake,
    history: [{ from: null, to: "INTEREST", days: 2 }],
  });

  await posting({
    companyId: sample.id,
    position: "Frontend Engineer",
    url: "https://example.com/jobs/sample-contract",
    source: "WANTEDLY",
    salaryMin: 400,
    salaryMax: 480,
    remoteDays: 1,
    techStack: "Vue",
    notes: fake,
    history: [
      { from: null, to: "INTEREST", days: 30 },
      { from: "INTEREST", to: "APPLIED", days: 24 },
      { from: "APPLIED", to: "CLOSED", days: 6 },
    ],
  });

  await posting({
    companyId: northwind.id,
    position: "SRE",
    url: "https://example.com/jobs/northwind-mock",
    source: "LINKEDIN",
    salaryMin: 700,
    salaryMax: 900,
    remoteDays: 4,
    techStack: "AWS, Go",
    notes: fake,
    history: [
      { from: null, to: "INTEREST", days: 28 },
      { from: "INTEREST", to: "APPLIED", days: 20 },
      { from: "APPLIED", to: "DOC_PASS", days: 13 },
      { from: "DOC_PASS", to: "FIRST_INTERVIEW", days: 8 },
      { from: "FIRST_INTERVIEW", to: "FINAL_INTERVIEW", days: 2 },
    ],
  });

  await posting({
    companyId: kumo.id,
    position: "Engineering Manager",
    url: "https://example.com/jobs/kumo-example",
    source: "LAPRAS",
    salaryMin: null,
    salaryMax: null,
    remoteDays: null,
    techStack: "TypeScript",
    notes: fake,
    history: [
      { from: null, to: "INTEREST", days: 40 },
      { from: "INTEREST", to: "APPLIED", days: 33 },
      { from: "APPLIED", to: "DOC_PASS", days: 25 },
      { from: "DOC_PASS", to: "FIRST_INTERVIEW", days: 18 },
      { from: "FIRST_INTERVIEW", to: "FINAL_INTERVIEW", days: 10 },
      { from: "FINAL_INTERVIEW", to: "OFFER", days: 1 },
    ],
  });

  await posting({
    companyId: paper.id,
    position: "SES Developer",
    url: "https://example.com/jobs/paper-tiger",
    source: "BIZREACH",
    salaryMin: 350,
    salaryMax: 400,
    remoteDays: 0,
    techStack: "Java",
    notes: fake,
    history: [{ from: null, to: "INTEREST", days: 7 }],
  });

  await prisma.scout.createMany({
    data: [
      {
        source: "FINDY",
        senderName: "Alex Example",
        senderKind: "RECRUITER",
        companyId: example.id,
        receivedAt: daysAgo(5),
        summary: "[가짜 예시] Example Cloud 백엔드 포지션을 소개하고 싶다는 메시지.",
        replied: false,
      },
      {
        source: "GREEN",
        senderName: "Morgan Sample",
        senderKind: "AGENT",
        companyId: placeholder.id,
        receivedAt: daysAgo(1),
        summary: "[가짜 예시] 어제 도착한 에이전트 메시지. 아직 3일이 지나지 않았습니다.",
        replied: false,
      },
      {
        source: "LINKEDIN",
        senderName: "Jamie Placeholder",
        senderKind: "COMPANY",
        companyId: northwind.id,
        receivedAt: daysAgo(12),
        repliedAt: daysAgo(9),
        summary: "[가짜 예시] Northwind Mock SRE 포지션. 이미 회신했습니다.",
        replied: true,
      },
      {
        source: "BIZREACH",
        senderName: "Casey Demo",
        senderKind: "AGENT",
        companyId: null,
        receivedAt: daysAgo(4),
        summary: "[가짜 예시] 회사 미정 SES 제안. 4일째 미회신.",
        replied: false,
      },
    ],
  });

  console.log("예시 데이터를 넣었습니다. 회사·공고·스카우트는 모두 가짜입니다.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
