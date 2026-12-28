// 日付は日本時間（Asia/Tokyo）の YYYY-MM-DD で扱う。サーバーの時刻帯に左右されないようにする

const TZ = "Asia/Tokyo";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 日本時間の今日（YYYY-MM-DD） */
export function todayJst(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** YYYY-MM-DD として正しい日付か */
export function isIsoDate(s: string | null | undefined): s is string {
  if (!s || !ISO_DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function toUtc(s: string): Date {
  return new Date(`${s}T00:00:00Z`);
}

/** b − a の日数 */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000);
}

export function addDays(s: string, n: number): string {
  const d = toUtc(s);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 使い始めた日を1週目とした週数 */
export function weekNumber(startedAt: string, on: string): number {
  return Math.floor(daysBetween(startedAt, on) / 7) + 1;
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** 12月28日（月） */
export function formatDayLong(s: string): string {
  const d = toUtc(s);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${WEEKDAYS[d.getUTCDay()]}）`;
}

/** 12/28 */
export function formatDayShort(s: string): string {
  const d = toUtc(s);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

/** 2026/12/28 */
export function formatDaySlash(s: string): string {
  return s.replaceAll("-", "/");
}

/** "2026-12" → その月の情報（カレンダー用） */
export function monthInfo(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    year: y,
    month: m,
    firstWeekday: first.getUTCDay(),
    days,
    start: `${y}-${pad(m)}-01`,
    end: `${y}-${pad(m)}-${pad(days)}`,
    prev: m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`,
    next: m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`,
  };
}

export function isYearMonth(s: string | null | undefined): s is string {
  return !!s && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}
