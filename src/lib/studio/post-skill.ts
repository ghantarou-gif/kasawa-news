import { readFileSync } from "node:fs";
import path from "node:path";

const CANDIDATES = [
  path.join(process.cwd(), "src/lib/studio/skills/gemini_skill_creepy.md"),
  path.join(process.cwd(), ".cursor/skills/japan-spot-culture-post/SKILL.md"),
];

const MAX_CHARS = 120_000;

export function loadPostSkill(): { name: string; text: string } {
  for (const file of CANDIDATES) {
    try {
      const text = readFileSync(file, "utf8").trim();
      if (!text) continue;
      const clipped =
        text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS)}\n\n（以降は長さのため省略）` : text;
      return { name: path.basename(file), text: clipped };
    } catch {
      /* try the next file */
    }
  }
  throw new Error("投稿スキルのファイルがありません。");
}
