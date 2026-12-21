import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { SERVER_DESCRIPTION, SERVER_ICON } from "../lib/constants";
import {
  agentCard,
  aiCatalog,
  llmsFullText,
  llmsText,
  publicSitemapUrls,
  registryServerJson,
  robotsText,
  serverCard,
  sitemapXml,
  wellKnownMcpServerCard,
} from "../lib/discovery";
import { treatments } from "../lib/data";
import { TOOLS } from "../lib/tool-catalog";
import { openApiDocument } from "../lib/openapi";
import { consumeRateLimit, resetRateLimitForTests } from "../lib/http";

describe("discovery documents", () => {
  it("matches the committed registry server.json", () => {
    const committed = JSON.parse(
      readFileSync(join(import.meta.dirname, "../server.json"), "utf8"),
    );
    assert.deepEqual(committed, registryServerJson());
    assert.equal(committed.description, SERVER_DESCRIPTION);
    assert.equal(committed.version, "1.0.2");
    assert.deepEqual(committed.repository, {
      url: "https://github.com/Mashwerk-LLC/one80rx-agents",
      source: "github",
    });
    assert.deepEqual(committed.icons, [SERVER_ICON]);
    assert.equal(committed.remotes[0].type, "streamable-http");
    assert.equal(committed.remotes[0].url, "https://agents.one80rx.com/mcp");
  });

  it("publishes the server card where the catalog points", () => {
    const catalog = aiCatalog();
    const card = serverCard();
    assert.equal(catalog.specVersion, "1.0");
    assert.equal(catalog.entries[0]?.type, "application/mcp-server-card+json");
    assert.equal(catalog.entries[0]?.url, "https://agents.one80rx.com/mcp/server-card");
    assert.equal(card.name, "com.one80rx/treatments");
    assert.deepEqual(card.icons, [SERVER_ICON]);
    assert.equal(card.remotes[0]?.url, "https://agents.one80rx.com/mcp");
    assert.ok(card.description.length <= 100);
  });

  it("allows AI crawlers and points llms.txt at the API", () => {
    assert.match(robotsText(), /User-agent: GPTBot\nAllow: \//);
    assert.match(robotsText(), /User-agent: ClaudeBot\nAllow: \//);
    assert.match(robotsText(), /Sitemap: https:\/\/agents\.one80rx\.com\/sitemap\.xml/);
    assert.match(llmsText(), /\/api\/v1\/treatments/);
    assert.match(llmsText(), /https:\/\/one80rx.com\/eligibility/);
    assert.match(llmsText(), /\/llms-full\.txt/);
  });

  it("publishes an A2A agent card for the read-only discovery API", () => {
    const card = agentCard();
    assert.equal(card.name, "One80Rx Treatments");
    assert.equal(card.version, "1.0.2");
    assert.equal(card.documentationUrl, "https://agents.one80rx.com/llms.txt");
    assert.equal(card.supportedInterfaces[0]?.url, "https://agents.one80rx.com/api/v1");
    assert.equal(card.supportedInterfaces[1]?.url, "https://agents.one80rx.com/mcp");
    assert.equal(card.skills.length, TOOLS.length + 1);
    for (const tool of TOOLS) {
      assert.ok(card.skills.some((skill) => skill.id === tool.name), tool.name);
    }
    assert.ok(card.skills.some((skill) => skill.id === "eligibility-handoff"));
    assert.match(JSON.stringify(card), /https:\/\/one80rx\.com\/eligibility/);
    assert.equal(card.capabilities.streaming, false);
  });

  it("publishes a well-known MCP server card for the seven read-only tools", () => {
    const card = wellKnownMcpServerCard();
    assert.equal(card.name, "com.one80rx/treatments");
    assert.equal(card.remotes[0]?.url, "https://agents.one80rx.com/mcp");
    assert.equal(card.authentication.required, false);
    assert.equal(card.tools.length, 7);
    assert.deepEqual(
      card.tools.map((tool) => tool.name),
      TOOLS.map((tool) => tool.name),
    );
    for (const tool of card.tools) {
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.equal(tool.annotations.destructiveHint, false);
    }
  });

  it("lists public canonical URLs in the sitemap", () => {
    const xml = sitemapXml();
    assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
    assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
    for (const loc of publicSitemapUrls()) {
      assert.match(xml, new RegExp(`<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>`));
    }
    for (const treatment of treatments) {
      assert.match(xml, new RegExp(`/api/v1/treatments/${treatment.slug}<`));
    }
    assert.equal(xml.includes("/api/v1/prescreen"), false);
    assert.equal(xml.includes("/mcp</loc>"), false);
  });

  it("expands llms.txt from repository treatment and tool data", () => {
    const text = llmsFullText();
    assert.match(text, /# One80Rx Agents/);
    assert.match(text, /https:\/\/one80rx\.com\/eligibility/);
    assert.match(text, /com\.one80rx\/treatments/);
    for (const treatment of treatments) {
      assert.match(text, new RegExp(treatment.slug));
      assert.match(text, new RegExp(treatment.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
    for (const tool of TOOLS) {
      assert.match(text, new RegExp(tool.name));
      assert.match(text, new RegExp(tool.description.slice(0, 40).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
  });

  it("documents the read endpoints in OpenAPI", () => {
    const spec = openApiDocument();
    const paths = spec.paths as Record<string, unknown>;
    assert.equal(spec.openapi, "3.1.0");
    assert.equal(spec.servers[0]?.url, "https://agents.one80rx.com");
    for (const path of [
      "/api/v1/treatments",
      "/api/v1/treatments/{slug}",
      "/api/v1/how-it-works",
      "/api/v1/faqs",
      "/api/v1/resources",
      "/api/v1/prescreen",
      "/api/v1/intake-link",
    ]) {
      assert.ok(paths[path], path);
    }
    assert.equal(paths["/api/v1/intake-session"], undefined);
  });
});

describe("rate limit", () => {
  it("limits a key after 60 calls in the same window", () => {
    resetRateLimitForTests();
    const now = 1_700_000_000_000;
    for (let i = 0; i < 60; i += 1) {
      assert.equal(consumeRateLimit("test-key", now + i).limited, false);
    }
    const blocked = consumeRateLimit("test-key", now + 61);
    assert.equal(blocked.limited, true);
    assert.ok(blocked.retryAfter > 0);
  });
});
