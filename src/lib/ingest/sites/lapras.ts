import { standardParser } from "@/lib/ingest/sites/standard";

export const laprasParser = standardParser({
  id: "lapras",
  source: "LAPRAS",
  domains: ["lapras.com"],
  subjectHints: /【\s*LAPRAS\s*】/i,
  linkHosts: ["lapras.com"],
  senderKind: "RECRUITER",
  scout: true,
});
