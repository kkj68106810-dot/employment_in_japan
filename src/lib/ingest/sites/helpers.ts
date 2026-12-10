import { clipLine, extractLinks } from "@/lib/extract/html-text";
import { extractSignals } from "@/lib/extract/signals";
import type { SenderKindId, SourceId } from "@/lib/constants";
import type { MailDocument } from "@/lib/ingest/mail";
import type { ExtractedJob, ParsedNotice } from "@/lib/ingest/types";

export function fieldAfter(text: string, labels: string[]): string | null {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const label of labels) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const inline = new RegExp(`^(?:【|\\[)?${escaped}(?:】|\\])?\\s*[:：]\\s*(.+)$`).exec(line);
      if (inline?.[1]) return cleanField(inline[1]);
      const heading = new RegExp(`^(?:【|\\[)${escaped}(?:】|\\])$`).exec(line);
      const next = lines[i + 1];
      if (heading && next && !/^【/.test(next)) return cleanField(next);
    }
  }
  return null;
}

function cleanField(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function subjectCompany(subject: string): string | null {
  const stripped = subject.replace(/【[^】]+】/g, "").trim();
  const match = stripped.match(/^(.+?)から/);
  if (!match) return null;
  const name = match[1].trim();
  if (name.length < 2 || name.length > 80) return null;
  return name;
}

export function splitMarkedBlocks(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const blocks: string[][] = [];
  let current: string[] | null = null;
  for (const line of lines) {
    if (/^\s*[■◆▼●]/.test(line)) {
      if (current && current.length > 0) blocks.push(current);
      current = [line];
    } else if (current) {
      current.push(line);
    }
  }
  if (current && current.length > 0) blocks.push(current);
  return blocks.map((block) => block.join("\n").trim()).filter(Boolean);
}

export function firstLink(links: string[], hosts: readonly string[]): string {
  const found = links.find((link) => {
    try {
      const host = new URL(link).hostname.toLowerCase();
      return hosts.some((item) => host === item || host.endsWith(`.${item}`));
    } catch {
      return false;
    }
  });
  return found ?? "";
}

function markerTitle(line: string): { company: string; position: string } | null {
  const stripped = line.replace(/^\s*[■◆▼●]\s*/, "").trim();
  const parts = stripped.split(/\s*[/／|｜]\s*/).map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  return { company: parts[0], position: parts.slice(1).join(" / ") };
}

export function jobFromBlock(block: string, hosts: readonly string[]): ExtractedJob | null {
  const first = block.split(/\r?\n/).find((line) => line.trim()) ?? "";
  const title = markerTitle(first);
  const company = title?.company || fieldAfter(block, ["会社名", "企業名", "社名"]) || "";
  const position = title?.position || fieldAfter(block, ["募集ポジション", "ポジション", "職種", "募集職種", "募集"]) || "";
  const links = [...extractLinks(block)];
  const url = firstLink(links, hosts) || links.find((link) => link.startsWith("http")) || "";
  if (!company && !position && !url) return null;
  return jobFromSignals(block, {
    companyName: company,
    position,
    url,
  });
}

export function jobFromSignals(
  text: string,
  seed: { companyName: string; position: string; url: string; notes?: string },
): ExtractedJob {
  const signals = extractSignals(text);
  const notes = [seed.notes, signals.notes].filter(Boolean).join("\n");
  return {
    companyName: clipLine(seed.companyName, 80),
    position: clipLine(seed.position, 120),
    url: seed.url.startsWith("http") ? seed.url.slice(0, 500) : "",
    salaryMin: signals.salaryMin,
    salaryMax: signals.salaryMax,
    remoteDays: signals.remoteDays,
    location: signals.location,
    companyType: signals.companyType,
    housingAllowance: signals.housingAllowance,
    techStack: signals.techStack,
    notes,
  };
}

export function receivedAt(mail: MailDocument): Date {
  return mail.date ?? new Date();
}

export function buildNotice(input: {
  mail: MailDocument;
  source: SourceId;
  kind: "scout" | "digest";
  senderName: string;
  senderKind: SenderKindId;
  parser: string;
  createScout: boolean;
  jobs: ExtractedJob[];
}): ParsedNotice {
  return {
    source: input.source,
    kind: input.kind,
    senderName: clipLine(input.senderName || input.mail.fromName || input.mail.fromEmail || "알 수 없는 보낸 사람", 80),
    senderKind: input.senderKind,
    parser: input.parser,
    subject: input.mail.subject,
    receivedAt: receivedAt(input.mail),
    createScout: input.createScout,
    jobs: input.jobs.filter((job) => job.companyName || job.position || job.url),
  };
}
