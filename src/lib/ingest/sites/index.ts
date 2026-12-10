import { bizreachParser } from "@/lib/ingest/sites/bizreach";
import { dodaParser } from "@/lib/ingest/sites/doda";
import { findyParser } from "@/lib/ingest/sites/findy";
import { forkwellParser } from "@/lib/ingest/sites/forkwell";
import { greenParser } from "@/lib/ingest/sites/green";
import { laprasParser } from "@/lib/ingest/sites/lapras";
import { mynaviParser } from "@/lib/ingest/sites/mynavi";
import type { SiteParser } from "@/lib/ingest/sites/standard";
import { wantedlyParser } from "@/lib/ingest/sites/wantedly";

export const SITE_PARSERS: SiteParser[] = [
  findyParser,
  greenParser,
  bizreachParser,
  laprasParser,
  dodaParser,
  mynaviParser,
  forkwellParser,
  wantedlyParser,
];

export function gmailSearchDomains(): string[] {
  const domains = new Set<string>();
  for (const parser of SITE_PARSERS) {
    for (const domain of parser.domains) domains.add(domain);
  }
  return [...domains];
}
