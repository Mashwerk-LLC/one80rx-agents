import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { SERVER_DESCRIPTION, SERVER_ICON } from "../lib/constants";
import { aiCatalog, llmsText, registryServerJson, robotsText, serverCard } from "../lib/discovery";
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
    assert.match(llmsText(), /\/api\/v1\/treatments/);
    assert.match(llmsText(), /https:\/\/one80rx.com\/eligibility/);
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
