import { standardParser } from "@/lib/ingest/sites/standard";

export const wantedlyParser = standardParser({
  id: "wantedly",
  source: "WANTEDLY",
  domains: ["wantedly.com"],
  subjectHints: /【\s*Wantedly\s*】|Wantedly/i,
  linkHosts: ["wantedly.com"],
  senderKind: "COMPANY",
  scout: true,
  companyFromSubject(subject) {
    const match = subject.match(/^(.+?)があなたに/);
    return match?.[1]?.trim() || null;
  },
});
