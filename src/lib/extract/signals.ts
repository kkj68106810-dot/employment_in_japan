export type HousingSignal = "YES" | "NO" | "UNKNOWN";
export type CompanySignal = "" | "INHOUSE" | "SES" | "CONTRACT" | "OTHER";

export type Signals = {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryKnown: boolean;
  remoteDays: number | null;
  remoteKnown: boolean;
  location: string;
  housingAllowance: HousingSignal;
  companyType: CompanySignal;
  employment: string;
  techStack: string;
  notes: string;
};

const PREFECTURE =
  "(?:北海道|東京都|京都府|大阪府|青森県|岩手県|宮城県|秋田県|山形県|福島県|茨城県|栃木県|群馬県|埼玉県|千葉県|神奈川県|新潟県|富山県|石川県|福井県|山梨県|長野県|岐阜県|静岡県|愛知県|三重県|滋賀県|奈良県|和歌山県|鳥取県|島根県|岡山県|広島県|山口県|徳島県|香川県|愛媛県|高知県|福岡県|佐賀県|長崎県|熊本県|大分県|宮崎県|鹿児島県|沖縄県)";

const TECH: { re: RegExp; label: string }[] = [
  { re: /TypeScript/i, label: "TypeScript" },
  { re: /JavaScript/i, label: "JavaScript" },
  { re: /Next\.js/i, label: "Next.js" },
  { re: /React/i, label: "React" },
  { re: /Vue(?:\.js)?/i, label: "Vue" },
  { re: /Node\.js/i, label: "Node.js" },
  { re: /(?<![A-Za-z])Java(?!Script)(?![A-Za-z])/i, label: "Java" },
  { re: /Kotlin/i, label: "Kotlin" },
  { re: /Spring(?:\s*Boot)?/i, label: "Spring" },
  { re: /(?<![A-Za-z])Go(?:lang)?(?![A-Za-z])/i, label: "Go" },
  { re: /Python/i, label: "Python" },
  { re: /Ruby(?:\s*on\s*Rails)?/i, label: "Ruby" },
  { re: /(?<![A-Za-z])PHP(?![A-Za-z])/i, label: "PHP" },
  { re: /(?<![A-Za-z])Rust(?![A-Za-z])/i, label: "Rust" },
  { re: /Swift/i, label: "Swift" },
  { re: /(?<![A-Za-z])AWS(?![A-Za-z])/i, label: "AWS" },
  { re: /(?<![A-Za-z])GCP(?![A-Za-z])/i, label: "GCP" },
  { re: /Azure/i, label: "Azure" },
  { re: /Docker/i, label: "Docker" },
  { re: /Kubernetes|k8s/i, label: "Kubernetes" },
  { re: /PostgreSQL|Postgres/i, label: "PostgreSQL" },
  { re: /MySQL/i, label: "MySQL" },
  { re: /Redis/i, label: "Redis" },
  { re: /GraphQL/i, label: "GraphQL" },
  { re: /Terraform/i, label: "Terraform" },
  { re: /Elasticsearch/i, label: "Elasticsearch" },
  { re: /(?<![A-Za-z])iOS(?![A-Za-z])/i, label: "iOS" },
  { re: /Android/i, label: "Android" },
];

function prepare(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/,/g, "")
    .replace(/[〜～~－–—−]/g, "-");
}

function toMan(raw: string): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  const man = n >= 100000 ? Math.round(n / 10000) : Math.round(n);
  if (man < 150 || man > 9999) return null;
  return man;
}

function salaryOf(text: string): { min: number | null; max: number | null; known: boolean } {
  const monthly = text.match(
    /月(?:給|収)\s*[:：]?\s*(\d+(?:\.\d+)?)\s*万?\s*(?:円)?\s*(?:-\s*(\d+(?:\.\d+)?)\s*万?\s*(?:円)?)?/,
  );
  if (monthly) {
    const min = Math.round(Number(monthly[1]) * 12);
    const max = monthly[2] ? Math.round(Number(monthly[2]) * 12) : null;
    if (min >= 150 && min <= 9999) return { min, max: max != null && max >= min ? max : null, known: true };
  }

  const labeled = text.match(
    /(?:年収|想定年収|給与|報酬|年俸)\s*[:：]?\s*(\d{3,7})\s*万?\s*(?:円)?\s*-\s*(\d{3,7})\s*万?\s*(?:円)?/,
  );
  const bare = text.match(/(\d{3,7})\s*万円\s*-\s*(\d{3,7})\s*万円/);
  const manRange = text.match(/(\d{3,5})\s*万\s*-\s*(\d{3,5})\s*万/);
  const range = labeled ?? bare ?? manRange;
  if (range) {
    const min = toMan(range[1]);
    const max = toMan(range[2]);
    if (min != null && max != null) {
      return min <= max ? { min, max, known: true } : { min: max, max: min, known: true };
    }
  }

  const open = text.match(/(?:年収|想定年収|給与|報酬|年俸)?\s*[:：]?\s*(\d{3,7})\s*万\s*(?:円)?\s*以上/);
  if (open) {
    const min = toMan(open[1]);
    if (min != null) return { min, max: null, known: true };
  }

  const maxOnly = text.match(/(?:年収|想定年収|給与|報酬|年俸)\s*[:：]?\s*-\s*(\d{3,7})\s*万/);
  if (maxOnly) {
    const max = toMan(maxOnly[1]);
    if (max != null) return { min: null, max, known: true };
  }

  return { min: null, max: null, known: false };
}

function remoteOf(text: string): { days: number | null; known: boolean } {
  const weekly = text.match(/週\s*([0-5])\s*日?\s*(?:リモート|在宅|テレワーク)/);
  if (weekly) return { days: Number(weekly[1]), known: true };
  const trailing = text.match(/(?:リモート|在宅|テレワーク)\s*(?:週\s*)?([0-5])\s*日/);
  if (trailing) return { days: Number(trailing[1]), known: true };
  const office = text.match(/週\s*([0-5])\s*(?:日\s*)?出社/);
  if (office) return { days: 5 - Number(office[1]), known: true };
  if (/フルリモート|フル在宅|完全在宅|完全リモート/.test(text)) return { days: 5, known: true };
  if (/リモート(?:ワーク)?(?:なし|不可)|在宅(?:なし|不可)|出社のみ|原則出社/.test(text)) return { days: 0, known: true };
  return { days: null, known: false };
}

function locationOf(text: string): string {
  const pref = text.match(new RegExp(`${PREFECTURE}[^\\n。]{0,24}`));
  const city = text.match(/(?:東京|大阪|渋谷|新宿|品川|目黒|横浜|名古屋|福岡|京都)[^\n。]{0,16}/);
  const raw = (pref?.[0] ?? city?.[0] ?? "").trim();
  const cleaned = raw.replace(/[（(][^）)\n]*(?:リモート|在宅|テレワーク|出社)[^）)\n]*[）)]/g, "").trim();
  if (cleaned) return cleaned.slice(0, 120);
  if (/フルリモート|フル在宅|完全リモート/.test(text)) return "フルリモート";
  return "";
}

function housingOf(text: string): HousingSignal {
  if (/(住宅手当|住宅補助|家賃補助)\s*[:：]?\s*(なし|無し|ありません)/.test(text)) return "NO";
  if (/(住宅手当|住宅補助|家賃補助)/.test(text)) return "YES";
  if (/do not provide housing|without housing|no housing allowance/i.test(text)) return "NO";
  if (/housing allowance|rent subsidy|rent allowance/i.test(text)) return "YES";
  return "UNKNOWN";
}

function companyOf(text: string): { type: CompanySignal; note: string } {
  const inhouse = /自社開発|自社サービス|自社プロダクト/.test(text);
  const sesNeg = /(?:SES|客先常駐)\s*(?:なし|無し|ではない|ではありません|NG)/.test(text);
  const ses = /(?:^|[^A-Za-z])SES(?:[^A-Za-z]|$)|客先常駐/.test(text) && !sesNeg;
  const contract = /受託開発|受託/.test(text);
  if (inhouse && ses) return { type: "OTHER", note: "본문에 自社開発와 SES가 함께 있습니다." };
  if (inhouse) return { type: "INHOUSE", note: "" };
  if (ses) return { type: "SES", note: "" };
  if (contract) return { type: "CONTRACT", note: "" };
  return { type: "", note: "" };
}

function employmentOf(text: string): string {
  const found = ["正社員", "契約社員", "業務委託", "派遣", "アルバイト"].filter((label) => text.includes(label));
  return found.join(", ");
}

function techOf(original: string): string {
  const labels: string[] = [];
  for (const item of TECH) {
    if (item.re.test(original) && !labels.includes(item.label)) labels.push(item.label);
    if (labels.length >= 12) break;
  }
  return labels.join(", ");
}

export function extractSignals(value: string): Signals {
  const text = prepare(value);
  const salary = salaryOf(text);
  const remote = remoteOf(text);
  const company = companyOf(text);
  const employment = employmentOf(text);
  const notes = [company.note, employment ? `고용 형태: ${employment}` : ""].filter(Boolean).join("\n");
  return {
    salaryMin: salary.min,
    salaryMax: salary.max,
    salaryKnown: salary.known,
    remoteDays: remote.days,
    remoteKnown: remote.known,
    location: locationOf(text),
    housingAllowance: housingOf(text),
    companyType: company.type,
    employment,
    techStack: techOf(value),
    notes,
  };
}
