export type DraftedShot = {
  brief: string;
  prompt: string;
};

export type DraftedPost = {
  templateId: string;
  templateName: string;
  text: string;
  gloss: string;
  facts: string;
  hooks: string[];
  images: DraftedShot[];
};

const TYPE_NAMES: Record<string, string> = {
  A: "保存型",
  B: "拡散型",
  C: "リプ型",
  保存型: "保存型",
  拡散型: "拡散型",
  リプ型: "リプ型",
};

function sliceJsonObject(text: string): string {
  const start = text.indexOf("{");
  if (start < 0) throw new Error("Gemini did not return JSON.");
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escape) escape = false;
      else if (char === "\\") escape = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{") depth += 1;
    if (char === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(start, index + 1);
    }
  }
  throw new Error("Gemini JSON was cut off.");
}

export function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const text = (fenced?.[1] ?? raw).trim();
  return JSON.parse(sliceJsonObject(text)) as unknown;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function cleanText(value: string): string {
  return value
    .split("\n")
    .filter((line) => !/https?:\/\//i.test(line))
    .map((line) => line.replace(/#[\p{L}\p{N}_]+/gu, "").trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, limit);
}

function shotsFrom(value: unknown, fallbackText: string): DraftedShot[] {
  const rows = Array.isArray(value) ? value : [];
  const shots = rows.flatMap((item) => {
    const row = asRecord(item);
    if (!row) return [];
    const brief = typeof row.brief === "string" ? row.brief.trim() : "";
    const prompt = typeof row.prompt === "string" ? row.prompt.trim() : "";
    if (!brief || !prompt) return [];
    return [{ brief, prompt }];
  });
  const limited = shots.slice(0, 3);
  if (limited.length > 0) return limited;
  const line = fallbackText.split("\n").find((item) => item.trim())?.trim() ?? "A winter scene in Japan";
  return [
    {
      brief: "本文の場面を1枚。文字は入れない。",
      prompt: line,
    },
  ];
}

export function parseGeminiPost(raw: string): DraftedPost {
  const parsed = asRecord(extractJson(raw));
  if (!parsed) throw new Error("Gemini did not return a post.");
  const first = Array.isArray(parsed.posts) ? asRecord(parsed.posts[0]) : parsed;
  if (!first) throw new Error("Gemini did not return a post.");

  const text = cleanText(typeof first.text === "string" ? first.text : "");
  if (!text) throw new Error("Gemini returned an empty post.");

  const rawId = String(first.templateId ?? "").trim();
  const rawName = String(first.templateName ?? "").trim();
  const letters: Record<string, string> = { A: "A", B: "B", C: "C", 保存型: "A", 拡散型: "B", リプ型: "C" };
  const templateId = letters[rawId] ?? letters[rawId.toUpperCase()] ?? letters[rawName] ?? rawId.slice(0, 12);
  const templateName = TYPE_NAMES[templateId] ?? TYPE_NAMES[rawName] ?? (rawName || "ポスト");

  const facts = stringList(first.facts, 12).join("\n");
  const gloss = typeof first.gloss === "string" ? first.gloss.trim() : "";

  return {
    templateId,
    templateName,
    text,
    gloss,
    facts,
    hooks: stringList(first.hooks, 10),
    images: shotsFrom(first.images, text),
  };
}
