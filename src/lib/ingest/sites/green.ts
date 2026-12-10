import { standardParser } from "@/lib/ingest/sites/standard";

export const greenParser = standardParser({
  id: "green",
  source: "GREEN",
  domains: ["green-japan.com"],
  subjectHints: /【\s*Green\s*】/i,
  linkHosts: ["green-japan.com"],
  senderKind: "RECRUITER",
  scout: false,
});
