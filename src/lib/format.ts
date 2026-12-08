const tokyoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const tokyoLong = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Tokyo",
  month: "long",
  day: "numeric",
  weekday: "short",
});

export function formatDate(date: Date): string {
  return tokyoDate.format(date).replaceAll("-", ".");
}

export function formatLongDate(date: Date): string {
  return tokyoLong.format(date);
}

export function toDateInput(date: Date): string {
  return tokyoDate.format(date);
}

export function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatRelativeDay(date: Date, now: Date): string {
  const days = Math.floor((now.getTime() - date.getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "오늘";
  if (days === 1) return "어제";
  return `${days}일 전`;
}

export function formatSalary(min: number | null, max: number | null): string {
  if (min == null && max == null) return "연봉 미정";
  if (min != null && max != null) return `${min}–${max}万円`;
  if (min != null) return `${min}万円〜`;
  return `〜${max}万円`;
}

export function formatRemote(days: number | null): string {
  if (days == null) return "리모트 미정";
  if (days === 0) return "리모트 없음";
  return `주 ${days}일`;
}

export function splitTech(value: string): string[] {
  return value
    .split(/[,，、|/]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function normalizeTech(value: string): string {
  return splitTech(value).join(", ");
}

export function salarySortKey(min: number | null, max: number | null): number {
  return max ?? min ?? -1;
}

export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
