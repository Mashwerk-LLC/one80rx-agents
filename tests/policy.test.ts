import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { DISCLAIMER, SERVER_DESCRIPTION } from "../lib/constants";
import { agentCard, llmsFullText, llmsText, wellKnownMcpServerCard } from "../lib/discovery";
import { resources, treatments } from "../lib/data";
import { TOOLS } from "../lib/tool-catalog";

const root = join(import.meta.dirname, "..");

const BRAND =
  /\b(ozempic|wegovy|rybelsus|mounjaro|zepbound|saxenda|victoza|trulicity|byetta|bydureon|adlyxin|contrave|qsymia|phentermine|adipex|viagra|cialis|levitra|vyleesi)\b/i;
const PRICE = /\$|\bpricing\b|\bflat-rate\b|\/mo\b|\bper month\b/i;
const OUTCOME =
  /\bweight loss\b|\blose weight\b|\bpounds\b|\bbody weight\b|\d+\s*%/i;

function filesUnder(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) found.push(...filesUnder(path));
    else if (entry.endsWith(".json") && entry !== "source-fingerprints.json") found.push(path);
  }
  return found;
}

describe("public copy", () => {
  it("keeps brand names and price language out of served content", () => {
    const route = readFileSync(join(root, "app/mcp/route.ts"), "utf8");
    const argumentDescriptions = [...route.matchAll(/\.describe\(\s*"([^"]*)"/g)]
      .map((match) => match[1])
      .join("\n");
    const blobs = [
      ...filesUnder(join(root, "data")).map((path) => [path, readFileSync(path, "utf8")] as const),
      ["app/page.tsx", readFileSync(join(root, "app/page.tsx"), "utf8")] as const,
      ["mcp argument descriptions", argumentDescriptions] as const,
      ["llms.txt", llmsText()] as const,
      ["llms-full.txt", llmsFullText()] as const,
      ["agent-card.json", JSON.stringify(agentCard())] as const,
      [
        "well-known mcp server card",
        JSON.stringify(wellKnownMcpServerCard()).replaceAll("$schema", "schema"),
      ] as const,
      ["tools", TOOLS.map((tool) => `${tool.title}\n${tool.description}`).join("\n")] as const,
      ["disclaimer", DISCLAIMER] as const,
    ];
    const hits: string[] = [];
    for (const [label, text] of blobs) {
      if (BRAND.test(text) || PRICE.test(text)) hits.push(label.replace(root, ""));
    }
    assert.deepEqual(hits, []);
    assert.match(argumentDescriptions, /slug exactly as returned by list_treatments/);
    assert.match(argumentDescriptions, /age in whole years, from 0 to 120/);
    assert.match(argumentDescriptions, /Two-letter USPS state code/);
    assert.match(argumentDescriptions, /Optional treatment protocol to pre-select/);
  });

  it("does not make outcome claims in treatment copy", () => {
    const hits: string[] = [];
    for (const treatment of treatments) {
      const text = [
        treatment.summary,
        treatment.whatItIs,
        treatment.form ?? "",
        ...treatment.mechanismNotes,
        ...treatment.process,
        ...treatment.safetyNotes,
      ].join("\n");
      if (OUTCOME.test(text) || PRICE.test(text) || BRAND.test(text)) {
        hits.push(treatment.slug);
      }
    }
    assert.deepEqual(hits, []);
  });

  it("points resource slugs at real learn guides", () => {
    const slugs = new Set(resources.map((item) => item.slug));
    for (const treatment of treatments) {
      for (const slug of treatment.relatedResourceSlugs) {
        assert.ok(slugs.has(slug), `${treatment.slug} -> ${slug}`);
      }
    }
  });

  it("keeps the registry description within 100 characters", () => {
    assert.ok(SERVER_DESCRIPTION.length <= 100);
    assert.ok(SERVER_DESCRIPTION.length > 0);
  });
});
