/**
 * Fetch every public One80Rx URL referenced in data/ and compare a hash of
 * the visible text with data/source-fingerprints.json.
 *
 *   node scripts/check-freshness.mjs          # fail on 404 or text change
 *   node scripts/check-freshness.mjs --write  # record the current hashes
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "data");
const fingerprintPath = join(dataDir, "source-fingerprints.json");
const write = process.argv.includes("--write");

function collectUrls() {
  const urls = new Set();
  for (const file of readdirSync(dataDir)) {
    if (!file.endsWith(".json") || file === "source-fingerprints.json") continue;
    const walk = (value) => {
      if (typeof value === "string") {
        if (/^https:\/\/(?:learn\.)?one80rx\.com(?:\/[^\s]*)?$/.test(value)) urls.add(value);
        return;
      }
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === "object") Object.values(value).forEach(walk);
    };
    walk(JSON.parse(readFileSync(join(dataDir, file), "utf8")));
  }
  urls.add("https://learn.one80rx.com/llms.txt");
  return [...urls].sort();
}

function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/[a-f0-9]{12,}/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchOne(url) {
  const response = await fetch(url, {
    redirect: "follow",
    headers: { "user-agent": "one80rx-agents-freshness" },
  });
  const body = await response.text();
  const text = visibleText(body);
  return {
    url,
    status: response.status,
    textSha256: createHash("sha256").update(text).digest("hex"),
  };
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: limit }, run));
  return results;
}

const urls = collectUrls();
const checked = await mapPool(urls, 4, fetchOne);
const failures = checked.filter((item) => item.status !== 200);
const previous = write
  ? null
  : JSON.parse(readFileSync(fingerprintPath, "utf8"));
const previousByUrl = new Map((previous?.sources ?? []).map((item) => [item.url, item]));

const changes = [];
if (!write) {
  for (const item of checked) {
    const prior = previousByUrl.get(item.url);
    if (!prior) changes.push({ url: item.url, reason: "new url" });
    else if (prior.textSha256 !== item.textSha256) {
      changes.push({ url: item.url, reason: "visible text changed" });
    }
  }
  for (const prior of previous.sources) {
    if (!checked.some((item) => item.url === prior.url)) {
      changes.push({ url: prior.url, reason: "url removed from data" });
    }
  }
}

const document = {
  generatedAt: new Date().toISOString(),
  sources: checked.map(({ url, status, textSha256 }) => ({ url, status, textSha256 })),
};

if (write) {
  writeFileSync(fingerprintPath, `${JSON.stringify(document, null, 2)}\n`);
  console.log(`Wrote ${checked.length} fingerprints`);
}

if (failures.length || changes.length) {
  console.error(JSON.stringify({ failures, changes }, null, 2));
  process.exit(1);
}

console.log(`Checked ${checked.length} URLs`);
