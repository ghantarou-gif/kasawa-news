import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const lib = await import(pathToFileURL(path.join(root, "src/lib/buzz-pack.ts")).href);

function usage() {
  console.error("usage: npm run buzz-pack -- <ids.json> [--out dir] [--axis text] [--locale ja|en]");
  process.exit(1);
}

const args = process.argv.slice(2);
let file = "";
let out = "";
let axis = "";
let locale = "ja";

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--out") {
    out = args[index + 1] ?? "";
    index += 1;
  } else if (arg === "--axis") {
    axis = args[index + 1] ?? "";
    index += 1;
  } else if (arg === "--locale") {
    locale = args[index + 1] === "en" ? "en" : "ja";
    index += 1;
  } else if (!arg.startsWith("--") && !file) {
    file = arg;
  } else {
    usage();
  }
}

if (!file) usage();

const raw = await readFile(path.resolve(file), "utf8");
const parsed = lib.readBuzzInput(raw, locale);
if (!parsed || parsed.kind !== "recorder") {
  console.error("IDのJSONとして読めません。拡張機能の保存ファイルを指定してください。");
  process.exit(1);
}

const total = Math.min(parsed.file.ids.length, 400);
let last = 0;
const pack = await lib.fetchPack(parsed.file, {
  axis,
  locale,
  onProgress: (done) => {
    if (done === total || done - last >= 10) {
      console.error(`${done}/${total}`);
      last = done;
    }
  },
});

const stamp = lib.tokyoStamp();
const dir = path.resolve(out || path.join(path.dirname(path.resolve(file)), `buzz-pack_${stamp}`));
await mkdir(dir, { recursive: true });

const jsonPath = path.join(dir, "buzz-pack.json");
const htmlPath = path.join(dir, "buzz-pack.html");
const translatePath = path.join(dir, "prompt-translate.txt");
const draftPath = path.join(dir, "prompt-draft.txt");

await writeFile(jsonPath, `${JSON.stringify(pack, null, 2)}\n`);
await writeFile(htmlPath, lib.renderBuzzHtml(pack, locale));
await writeFile(translatePath, `${lib.buildTranslatePrompt(pack, locale)}\n`);
await writeFile(draftPath, `${lib.buildDraftPrompt(pack, locale)}\n`);

const failed = pack.posts.filter((post) => post.error).length;
console.log(jsonPath);
console.log(htmlPath);
console.log(translatePath);
console.log(draftPath);
console.error(`ok ${pack.posts.length - failed} / failed ${failed}`);
if (failed === pack.posts.length) process.exit(1);
