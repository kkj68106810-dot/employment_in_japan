import { standardParser } from "@/lib/ingest/sites/standard";

export const mynaviParser = standardParser({
  id: "mynavi",
  source: "MYNAVI",
  domains: ["mynavi.jp"],
  subjectHints: /マイナビ転職|【\s*マイナビ\s*】/,
  linkHosts: ["mynavi.jp"],
  senderKind: "AGENT",
  scout: false,
});
