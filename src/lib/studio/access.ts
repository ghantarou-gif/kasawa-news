import { timingSafeEqual } from "node:crypto";
import { MEMBER_COOKIE, tokenMatches } from "@/lib/member";

function cookieValue(request: Request, name: string): string | undefined {
  const part = request.headers
    .get("cookie")
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));
  if (!part) return undefined;
  try {
    return decodeURIComponent(part.slice(name.length + 1));
  } catch {
    return undefined;
  }
}

export function memberRequestOpen(request: Request): boolean {
  return tokenMatches(cookieValue(request, MEMBER_COOKIE));
}

function bearerMatches(request: Request, secret: string): boolean {
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
  const left = Buffer.from(token);
  const right = Buffer.from(secret);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function cronRequestOk(request: Request): boolean {
  return bearerMatches(request, process.env.CRON_SECRET?.trim() ?? "");
}

/** Shared secret for the external bookmark and video ingest. Unset means closed. */
export function stockIngestOk(request: Request): boolean {
  return bearerMatches(request, process.env.STOCK_INGEST_SECRET?.trim() ?? "");
}
