import {
  PrismaClient,
  type ApplicationStage,
  type CompanyType,
  type HousingAllowance,
  type SenderKind,
  type SourceSite,
} from "@prisma/client";

const prisma = new PrismaClient();
const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

type PostingSeed = {
  companyName: string;
  position: string;
  postingUrl: string;
  sourceSite: SourceSite;
  salaryMinMan: number | null;
  salaryMaxMan: number | null;
  remoteDays: number | null;
  companyType: CompanyType;
  housingAllowance: HousingAllowance;
  location: string;
  techStack: string;
  notes: string;
  history: { to: ApplicationStage; daysAgo: number }[];
};

async function createPosting(seed: PostingSeed) {
  const stage = seed.history.at(-1)?.to ?? "INTEREST";
  let previous: ApplicationStage | null = null;
  const stageEvents = seed.history.map((event) => {
    const row = {
      fromStage: previous,
      toStage: event.to,
      changedAt: daysAgo(event.daysAgo),
    };
    previous = event.to;
    return row;
  });

  return prisma.posting.create({
    data: {
      companyName: seed.companyName,
      position: seed.position,
      postingUrl: seed.postingUrl,
      sourceSite: seed.sourceSite,
      salaryMinMan: seed.salaryMinMan,
      salaryMaxMan: seed.salaryMaxMan,
      remoteDays: seed.remoteDays,
      companyType: seed.companyType,
      housingAllowance: seed.housingAllowance,
      location: seed.location,
      techStack: seed.techStack,
      notes: seed.notes,
      stage,
      stageEvents: { create: stageEvents },
    },
  });
}

async function main() {
  const [postings, scouts] = await Promise.all([prisma.posting.count(), prisma.scout.count()]);
  if (postings > 0 || scouts > 0) {
    throw new Error("이미 공고나 스카우트가 있습니다. 예시로 되돌리려면 npm run db:reset 을 실행하세요.");
  }

  const note = "가짜 예시입니다. 실제 회사나 채용 공고가 아닙니다.";

  const momotech = await createPosting({
    companyName: "Momotech Example",
    position: "백엔드 엔지니어",
    postingUrl: "https://example.com/jobs/momotech-backend",
    sourceSite: "FINDY",
    salaryMinMan: 620,
    salaryMaxMan: 780,
    remoteDays: 4,
    companyType: "IN_HOUSE",
    housingAllowance: "YES",
    location: "東京都渋谷区",
    techStack: "Spring Boot, AWS, PostgreSQL",
    notes: `${note} 自社開発, 주 4일 원격, 住宅手当, 도쿄.`,
    history: [{ to: "INTEREST", daysAgo: 12 }],
  });

  const sakura = await createPosting({
    companyName: "Sakura Staffing Example",
    position: "자바 엔지니어",
    postingUrl: "https://example.com/jobs/sakura-java",
    sourceSite: "DODA",
    salaryMinMan: 480,
    salaryMaxMan: 560,
    remoteDays: 1,
    companyType: "SES",
    housingAllowance: "NO",
    location: "東京都品川区",
    techStack: "Java, Spring",
    notes: `${note} SES 현장 예시.`,
    history: [
      { to: "INTEREST", daysAgo: 20 },
      { to: "APPLIED", daysAgo: 9 },
    ],
  });

  const osaka = await createPosting({
    companyName: "Osaka Contract Example",
    position: "풀스택 엔지니어",
    postingUrl: "https://example.com/jobs/osaka-contract",
    sourceSite: "GREEN",
    salaryMinMan: 500,
    salaryMaxMan: 640,
    remoteDays: 3,
    companyType: "CONTRACT",
    housingAllowance: "UNKNOWN",
    location: "大阪府大阪市",
    techStack: "Next.js, Vue",
    notes: `${note} 수탁 개발, 오사카.`,
    history: [
      { to: "INTEREST", daysAgo: 30 },
      { to: "APPLIED", daysAgo: 18 },
      { to: "DOC_PASSED", daysAgo: 6 },
    ],
  });

  await createPosting({
    companyName: "Minato Product Example",
    position: "프로덕트 엔지니어",
    postingUrl: "https://example.com/jobs/minato-product",
    sourceSite: "JAPAN_DEV",
    salaryMinMan: 750,
    salaryMaxMan: 950,
    remoteDays: 3,
    companyType: "IN_HOUSE",
    housingAllowance: "YES",
    location: "Tokyo, Minato",
    techStack: "Next.js, TypeScript, AWS",
    notes: `${note} 적합도가 높은 자사 개발 포지션.`,
    history: [
      { to: "INTEREST", daysAgo: 40 },
      { to: "APPLIED", daysAgo: 28 },
      { to: "DOC_PASSED", daysAgo: 14 },
      { to: "FIRST_INTERVIEW", daysAgo: 3 },
    ],
  });

  await createPosting({
    companyName: "Harbor Remote Example",
    position: "프론트엔드 엔지니어",
    postingUrl: "https://example.com/jobs/harbor-frontend",
    sourceSite: "WANTEDLY",
    salaryMinMan: 450,
    salaryMaxMan: 500,
    remoteDays: 5,
    companyType: "OTHER",
    housingAllowance: "NO",
    location: "フルリモート",
    techStack: "Vue, TypeScript",
    notes: `${note} 풀 리모트지만 도쿄 표기가 없고, 보류된 건.`,
    history: [
      { to: "INTEREST", daysAgo: 25 },
      { to: "REJECTED_OR_HOLD", daysAgo: 8 },
    ],
  });

  await createPosting({
    companyName: "Blank Salary Example",
    position: "플랫폼 엔지니어",
    postingUrl: "https://example.com/jobs/blank-salary",
    sourceSite: "BIZREACH",
    salaryMinMan: null,
    salaryMaxMan: null,
    remoteDays: 4,
    companyType: "IN_HOUSE",
    housingAllowance: "UNKNOWN",
    location: "도쿄",
    techStack: "Spring Boot, Kotlin",
    notes: `${note} 연봉과 住宅手当이 비어 있는 카드.`,
    history: [
      { to: "INTEREST", daysAgo: 21 },
      { to: "APPLIED", daysAgo: 15 },
      { to: "DOC_PASSED", daysAgo: 9 },
      { to: "FIRST_INTERVIEW", daysAgo: 5 },
      { to: "FINAL_INTERVIEW", daysAgo: 1 },
    ],
  });

  const offer = await createPosting({
    companyName: "Offer Sample Labs",
    position: "시니어 백엔드",
    postingUrl: "https://example.com/jobs/offer-sample",
    sourceSite: "LAPRAS",
    salaryMinMan: 800,
    salaryMaxMan: 1000,
    remoteDays: 3,
    companyType: "IN_HOUSE",
    housingAllowance: "YES",
    location: "東京都千代田区",
    techStack: "Spring Boot, AWS",
    notes: `${note} 내정까지 진행된 가짜 타임라인.`,
    history: [
      { to: "INTEREST", daysAgo: 50 },
      { to: "APPLIED", daysAgo: 42 },
      { to: "DOC_PASSED", daysAgo: 30 },
      { to: "FIRST_INTERVIEW", daysAgo: 18 },
      { to: "FINAL_INTERVIEW", daysAgo: 10 },
      { to: "OFFER", daysAgo: 2 },
    ],
  });

  const scoutRows: {
    sourceSite: SourceSite;
    senderName: string;
    senderKind: SenderKind;
    postingId: string | null;
    companyLabel: string | null;
    receivedAt: Date;
    summary: string;
    replied: boolean;
    repliedAt: Date | null;
  }[] = [
    {
      sourceSite: "FINDY",
      senderName: "Hana Example",
      senderKind: "RECRUITER",
      postingId: momotech.id,
      companyLabel: null,
      receivedAt: daysAgo(1),
      summary: "가짜 스카우트. Spring 백엔드 포지션을 제안했습니다.",
      replied: false,
      repliedAt: null,
    },
    {
      sourceSite: "BIZREACH",
      senderName: "Taro Example",
      senderKind: "AGENT",
      postingId: sakura.id,
      companyLabel: null,
      receivedAt: daysAgo(6),
      summary: "SES 현장 제안을 보낸 가짜 메시지입니다. 답장하지 않은 지 3일이 넘습니다.",
      replied: false,
      repliedAt: null,
    },
    {
      sourceSite: "GREEN",
      senderName: "Osaka Hiring Example",
      senderKind: "COMPANY",
      postingId: osaka.id,
      companyLabel: null,
      receivedAt: daysAgo(10),
      summary: "서류 일정을 물어본 가짜 메시지. 이미 답장했습니다.",
      replied: true,
      repliedAt: daysAgo(8),
    },
    {
      sourceSite: "LAPRAS",
      senderName: "Rin Example",
      senderKind: "RECRUITER",
      postingId: null,
      companyLabel: "Unlinked Example KK",
      receivedAt: daysAgo(4),
      summary: "공고 카드가 없는 가짜 스카우트입니다.",
      replied: false,
      repliedAt: null,
    },
    {
      sourceSite: "LINKEDIN",
      senderName: "Offer Desk Example",
      senderKind: "COMPANY",
      postingId: offer.id,
      companyLabel: null,
      receivedAt: daysAgo(0.2),
      summary: "내정 이후 조건을 확인하자는 가짜 메시지. 아직 답장 전이고 3일이 되지 않았습니다.",
      replied: false,
      repliedAt: null,
    },
  ];

  await prisma.scout.createMany({ data: scoutRows });
  console.log(`가짜 예시 ${7}개 공고와 ${scoutRows.length}개 스카우트를 넣었습니다.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
