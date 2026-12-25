export const GOAL_TAGS = [
  "viral",
  "follow",
  "replies",
  "timely",
  "safe",
] as const;

export type GoalTag = (typeof GOAL_TAGS)[number];

export type SyntaxTemplate = {
  id: string;
  name: string;
  skeleton: string;
  intent: string;
  goals: GoalTag[];
  example: string;
};

export type Voice = {
  id: string;
  handle: string;
  displayName: string;
  language: "en" | "ja";
  rules: string[];
  templates: SyntaxTemplate[];
  builtin?: boolean;
};

export type StoryInput = {
  title: string;
  url: string;
  excerpt: string;
  source: string;
  notes: string;
};

export type GeneratedPost = {
  templateId: string;
  templateName: string;
  text: string;
  gloss: string;
  chars: number;
};

export type HeadlineOption = {
  id: string;
  title: string;
  url: string;
  excerpt: string;
  source: string;
};

export type StockRegion = "海外" | "日本";

export type StockImage = {
  url?: string;
  src?: string;
  alt?: string;
  credit?: string;
  sourceUrl?: string;
};

export type StockPost = {
  id: string;
  text: string;
  /** Older posts-v2 rows may store the English copy only here. */
  body?: string;
  gloss: string;
  templateId: string;
  templateName: string;
  title?: string;
  category?: string;
  createdAt: string;
  copiedAt: string | null;
  status?: string;
  /** Standard trend-shelf flag from the production controller. */
  isTrend?: boolean;
  /** Older alias kept so previously saved trend moves still load. */
  isTrendSchedule?: boolean;
  /** ISO 8601 schedule instant, such as `2026-12-21T20:00:00+09:00`. */
  scheduledAt?: string | null;
  /** Calendar day, such as `2026-12-21` or `12/21`. */
  scheduledDate?: string | null;
  /** Clock time, such as `20:00 JST`. */
  scheduledTime?: string | null;
  /** Posting order inside the schedule, such as `1` for `#01`. */
  postOrder?: number | null;
  /** Why this trend was selected for the schedule. */
  trendReason?: string | null;
  /** Older alias for `trendReason`. */
  selectionReason?: string | null;
  /** Older alias for `trendReason`. */
  whySelected?: string | null;
  /** US keyword this trend post is aiming at. */
  trendKeyword?: string | null;
  quoteUrl?: string | null;
  /** X video embed URL, such as `https://x.com/handle/status/123/video/1`. */
  embedUrl?: string | null;
  geminiUrl?: string | null;
  bot?: string | null;
  source?: string | null;
  points?: string[] | string;
  images?: StockImage[];
  /** Story-stock lane, such as `story` or `nfl`. Missing posts sit in the story archive. */
  lane?: string | null;
  /** Shelf inside the lane, such as `patriot`. `archive` is the past shelf. */
  shelf?: string | null;
  /** Alternate English openings for a bookmark rewrite. At most three. */
  hooks?: string[];
  /** Original post URL, kept as the agent sent it. */
  sourceUrl?: string | null;
  /** Author handle without `@`. */
  sourceHandle?: string | null;
  /** Dedupe key: a status id, or `url:` plus a normalized URL. */
  sourceId?: string | null;
  /** Still image. Bookmark shelf only. */
  imageUrl?: string | null;
  /** Hosted mp4 the browser can play. Not stored on this site. */
  videoUrl?: string | null;
  videoPoster?: string | null;
  durationSec?: number | null;
  /** Credit line, such as `Credit: @handle`. */
  credit?: string | null;
  /** Likes at the moment a video was picked. */
  likes?: number | null;
  /** Likes per hour at the moment a video was picked. */
  likesPerHour?: number | null;
  region?: StockRegion | string | null;
};
