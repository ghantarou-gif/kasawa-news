import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { parseGeminiPost } from "../src/lib/studio/gemini-parse.ts";
import { likeBarIssues } from "../src/lib/studio/like-bar.ts";
import { readStockImage, saveStockImage } from "../src/lib/studio/stock-images.ts";

const SAMPLE = `{
  "templateId": "A",
  "templateName": "保存型",
  "text": "There is a ship in Abashiri.\\nIt leaves while the harbor is still dark.\\n\\nSee https://example.com for hours.",
  "gloss": "網走の船。",
  "hooks": ["There is a ship in Abashiri.", ""],
  "images": [
    {"brief": "暗い港の船", "prompt": "icebreaker at a dark harbor"},
    {"brief": "流氷", "prompt": "sea ice at dawn"},
    {"brief": "甲板", "prompt": "empty deck"},
    {"brief": "余分", "prompt": "drop me"}
  ],
  "facts": ["出港時刻は [要確認]"]
}`;

test("parseGeminiPost keeps one to three shots and drops links", () => {
  const post = parseGeminiPost("```json\n" + SAMPLE + "\n```");
  assert.equal(post.templateId, "A");
  assert.equal(post.templateName, "保存型");
  assert.equal(post.images.length, 3);
  assert.equal(post.images[0].brief, "暗い港の船");
  assert.equal(post.hooks.length, 1);
  assert.equal(post.facts, "出港時刻は [要確認]");
  assert.equal(post.text.includes("http"), false);
});

test("parseGeminiPost accepts a Japanese type name and invents one shot", () => {
  const post = parseGeminiPost('{"templateId":"拡散型","text":"A quiet fact.\\nThat is the whole post."}');
  assert.equal(post.templateId, "B");
  assert.equal(post.templateName, "拡散型");
  assert.equal(post.images.length, 1);
  assert.match(post.images[0].brief, /1枚/);
});

test("parseGeminiPost rejects an empty body", () => {
  assert.throws(() => parseGeminiPost('{"text":"   "}'), /empty post/);
});

test("like bar keeps a short measured post and rejects a travel guide", () => {
  const short = likeBarIssues({
    text: "For fifty eight years, my boss sliced beef as thin as paper.\nHe still checks the edge with his thumb.",
    templateId: "B",
    imageCount: 1,
  });
  assert.deepEqual(short, []);

  const guide = likeBarIssues({
    text: "There is a hidden gem nestled in Hokkaido. You should add it to your bucket list. The ship leaves at 9. Tickets are 3000 yen. Stay for the view and tell your friends this is why Japan is special. Bring a coat and come back in January when the ice is thick enough to walk.",
    templateId: "A",
    imageCount: 3,
  });
  assert.ok(guide.some((issue) => issue.includes("保存型")));
  assert.ok(guide.some((issue) => issue.includes("パンフレット")));
  assert.ok(guide.some((issue) => issue.includes("1枚")));

  const address = likeBarIssues({
    text: "Dear Muslims, there is something I want to say.\nThis kitchen still cooks the same broth.",
    templateId: "B",
    imageCount: 1,
  });
  assert.ok(address.some((issue) => issue.includes("呼びかけ")));
});

test("stock images round-trip on disk", async () => {
  const previous = process.cwd();
  const dir = await mkdtemp(path.join(tmpdir(), "stock-images-"));
  process.chdir(dir);
  try {
    const id = "11111111-1111-4111-8111-111111111111";
    const bytes = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    await saveStockImage(id, 0, bytes);
    const read = await readStockImage(id, 0);
    assert.ok(read);
    assert.equal(read.toString("base64"), bytes.toString("base64"));
    await assert.rejects(() => saveStockImage("../etc", 0, bytes));
  } finally {
    process.chdir(previous);
    await rm(dir, { recursive: true, force: true });
  }
});
