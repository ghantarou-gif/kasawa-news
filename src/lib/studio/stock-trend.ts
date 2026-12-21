import { postCategory, postCopied, postTitle } from "./stock-post";
import type { StockPost } from "./types";

export const TREND_SHELF = "trend";
export const TREND_MOVE_VALUE = "__trend_shelf__";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

export type TrendSchedule = {
  dateKey: string;
  dateLabel: string;
  timeLabel: string;
  order: number | null;
  orderLabel: string;
  sortDate: string;
  sortMinutes: number;
  sortOrder: number;
};

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function hasScheduleField(post: StockPost): boolean {
  return Boolean(text(post.scheduledAt) || text(post.scheduledDate) || text(post.scheduledTime));
}

export function isTrendPost(post: StockPost): boolean {
  if (post.isTrend === true) return true;
  if (post.isTrend === false) return false;
  if (post.isTrendSchedule === false) return false;
  if (post.shelf === TREND_SHELF || post.isTrendSchedule === true) return true;
  if (hasScheduleField(post)) return true;
  const category = postCategory(post);
  return category.includes("投稿スケジュール") || category.includes("トレンド");
}

export function trendPosts(posts: StockPost[]): StockPost[] {
  return sortTrendPosts(posts.filter(isTrendPost));
}

function jstParts(iso: string): { dateKey: string; hour: number; minute: number } | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const year = read("year");
  const month = read("month");
  const day = read("day");
  const hour = Number(read("hour"));
  const minute = Number(read("minute"));
  if (!year || !month || !day || !Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return { dateKey: `${year}-${month}-${day}`, hour, minute };
}

function yearHint(post: StockPost): number {
  const fromAt = text(post.scheduledAt) ? jstParts(text(post.scheduledAt)) : null;
  if (fromAt) return Number(fromAt.dateKey.slice(0, 4));
  const created = text(post.createdAt) ? jstParts(text(post.createdAt)) : null;
  if (created) return Number(created.dateKey.slice(0, 4));
  return new Date().getFullYear();
}

function parseDateKey(raw: string, year: number): string | null {
  const value = raw.trim();
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) return `${iso[1]}-${pad(Number(iso[2]))}-${pad(Number(iso[3]))}`;
  const md = value.match(/^(\d{1,2})[\/\-.](\d{1,2})$/);
  if (md) return `${year}-${pad(Number(md[1]))}-${pad(Number(md[2]))}`;
  const inText = value.match(/(\d{1,2})[\/\-.](\d{1,2})/);
  if (inText) return `${year}-${pad(Number(inText[1]))}-${pad(Number(inText[2]))}`;
  return null;
}

function addDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

function weekdayLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return "";
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? "";
}

export function formatDateLabel(dateKey: string): string {
  if (!dateKey) return "日付未設定";
  const [, month, day] = dateKey.split("-");
  const weekday = weekdayLabel(dateKey);
  return `${Number(month)}/${Number(day)}${weekday ? `(${weekday})` : ""}`;
}

function parseClock(raw: string): { hour: number; minute: number; nextDay: boolean } | null {
  const value = raw.trim();
  if (!value) return null;
  const nextDay = /翌/.test(value);
  const match = value.match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || minute > 59) return null;
  if (hour === 24 && minute === 0) return { hour: 24, minute: 0, nextDay };
  if (hour > 23) return null;
  return { hour, minute, nextDay };
}

function parseOrder(post: StockPost): number | null {
  if (typeof post.postOrder === "number" && Number.isFinite(post.postOrder)) return Math.trunc(post.postOrder);
  const title = text(post.title) || postTitle(post);
  const match = title.match(/#\s*0*(\d{1,3})/);
  return match ? Number(match[1]) : null;
}

function formatTimeLabel(hour: number, minute: number): string {
  return `${pad(hour)}:${pad(minute)} JST`;
}

export function parseTrendSchedule(post: StockPost): TrendSchedule {
  const year = yearHint(post);
  const title = text(post.title);
  const category = text(post.category);
  const scheduledAt = text(post.scheduledAt) ? jstParts(text(post.scheduledAt)) : null;
  const created = text(post.createdAt) ? jstParts(text(post.createdAt)) : null;

  let dateKey =
    scheduledAt?.dateKey ||
    parseDateKey(text(post.scheduledDate), year) ||
    parseDateKey(category, year) ||
    created?.dateKey ||
    "";

  const clock =
    parseClock(text(post.scheduledTime)) ||
    parseClock(title) ||
    (scheduledAt ? { hour: scheduledAt.hour, minute: scheduledAt.minute, nextDay: false } : null);

  if (clock?.nextDay && dateKey) dateKey = addDays(dateKey, 1);

  const order = parseOrder(post);
  const timeLabel = clock ? formatTimeLabel(clock.hour, clock.minute) : text(post.scheduledTime);
  const sortMinutes = clock ? clock.hour * 60 + clock.minute : 99 * 60;

  return {
    dateKey,
    dateLabel: formatDateLabel(dateKey),
    timeLabel,
    order,
    orderLabel: order != null ? `#${String(order).padStart(2, "0")}` : "",
    sortDate: dateKey || "9999-99-99",
    sortMinutes,
    sortOrder: order ?? 999,
  };
}

export function sortTrendPosts(posts: StockPost[]): StockPost[] {
  return [...posts].sort((a, b) => {
    const left = parseTrendSchedule(a);
    const right = parseTrendSchedule(b);
    if (left.sortDate !== right.sortDate) return left.sortDate.localeCompare(right.sortDate);
    if (left.sortMinutes !== right.sortMinutes) return left.sortMinutes - right.sortMinutes;
    if (left.sortOrder !== right.sortOrder) return left.sortOrder - right.sortOrder;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function groupTrendPosts(posts: StockPost[]): { dateKey: string; dateLabel: string; posts: StockPost[] }[] {
  const groups: { dateKey: string; dateLabel: string; posts: StockPost[] }[] = [];
  for (const post of sortTrendPosts(posts)) {
    const schedule = parseTrendSchedule(post);
    const last = groups[groups.length - 1];
    if (last && last.dateKey === schedule.dateKey) {
      last.posts.push(post);
      continue;
    }
    groups.push({ dateKey: schedule.dateKey, dateLabel: schedule.dateLabel, posts: [post] });
  }
  return groups;
}

export function trendUnusedCount(posts: StockPost[]): number {
  return posts.filter((post) => isTrendPost(post) && !postCopied(post)).length;
}
