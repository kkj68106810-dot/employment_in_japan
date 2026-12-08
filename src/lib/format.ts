const tokyoDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "short",
  day: "numeric",
});

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return tokyoDate.format(date);
}

export function formatDateInput(value: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function formatSalary(min: number | null, max: number | null): string {
  if (min == null && max == null) return "연봉 미기재";
  if (min != null && max != null && min !== max) return `${min}–${max}万円`;
  return `${min ?? max}万円`;
}

export function formatRemote(days: number | null): string {
  if (days == null) return "원격 미기재";
  if (days === 0) return "원격 없음";
  return `주 ${days}일`;
}

export function formatAge(from: Date | string, now: Date): string {
  const date = typeof from === "string" ? new Date(from) : from;
  const days = Math.floor((now.getTime() - date.getTime()) / DAY_MS);
  if (days < 0) return formatDate(date);
  if (days === 0) return "오늘";
  if (days === 1) return "어제";
  return `${days}일 전`;
}
