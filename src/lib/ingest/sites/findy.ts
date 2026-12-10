import { standardParser } from "@/lib/ingest/sites/standard";

export const findyParser = standardParser({
  id: "findy",
  source: "FINDY",
  domains: ["findy-code.io", "findy.co.jp"],
  subjectHints: /【\s*Findy\s*】|ファインディ/i,
  linkHosts: ["findy-code.io", "findy.co.jp"],
  senderKind: "RECRUITER",
  scout: true,
});
