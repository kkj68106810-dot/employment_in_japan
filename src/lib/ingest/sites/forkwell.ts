import { standardParser } from "@/lib/ingest/sites/standard";

export const forkwellParser = standardParser({
  id: "forkwell",
  source: "FORKWELL",
  domains: ["forkwell.com"],
  subjectHints: /【\s*Forkwell\s*】/i,
  linkHosts: ["forkwell.com"],
  senderKind: "RECRUITER",
  scout: true,
});
