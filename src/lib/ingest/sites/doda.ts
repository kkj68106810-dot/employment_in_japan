import { standardParser } from "@/lib/ingest/sites/standard";

export const dodaParser = standardParser({
  id: "doda",
  source: "DODA",
  domains: ["doda.jp"],
  subjectHints: /【\s*doda\s*】/i,
  linkHosts: ["doda.jp"],
  senderKind: "AGENT",
  scout: false,
});
