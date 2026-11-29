import { createHash } from "node:crypto";
import {
  DISCLAIMER,
  ELIGIBILITY_URL,
  LEARN_URL,
  MAIN_SITE_URL,
  PUBLIC_BASE_URL,
  SERVER_DESCRIPTION,
  SERVER_ICON,
  SERVER_NAME,
  SERVER_TITLE,
  SERVER_VERSION,
} from "@/lib/constants";
import { TOOLS } from "@/lib/tool-catalog";

/**
 * Protocol revisions this deployment serves.
 * mcp-handler 2 serves 2026-07-28 natively and stateless Streamable HTTP
 * for the 2025 revisions. The removed HTTP+SSE revisions are not listed.
 */
export const SUPPORTED_PROTOCOL_VERSIONS = [
  "2026-07-28",
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
] as const;

export function serverCard() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json",
    name: SERVER_NAME,
    title: SERVER_TITLE,
    description: SERVER_DESCRIPTION,
    version: SERVER_VERSION,
    websiteUrl: PUBLIC_BASE_URL,
    icons: [SERVER_ICON],
    remotes: [
      {
        type: "streamable-http" as const,
        url: `${PUBLIC_BASE_URL}/mcp`,
        supportedProtocolVersions: [...SUPPORTED_PROTOCOL_VERSIONS],
      },
    ],
  };
}

export function aiCatalog() {
  return {
    specVersion: "1.0",
    entries: [
      {
        identifier: "urn:air:one80rx.com:mcp:treatments",
        type: "application/mcp-server-card+json",
        url: `${PUBLIC_BASE_URL}/mcp/server-card`,
      },
    ],
  };
}

export function registryServerJson() {
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
    name: SERVER_NAME,
    title: SERVER_TITLE,
    description: SERVER_DESCRIPTION,
    version: SERVER_VERSION,
    websiteUrl: PUBLIC_BASE_URL,
    repository: {
      url: "https://github.com/Mashwerk-LLC/one80rx-agents",
      source: "github",
    },
    remotes: [
      {
        type: "streamable-http",
        url: `${PUBLIC_BASE_URL}/mcp`,
      },
    ],
    icons: [SERVER_ICON],
  };
}

export function llmsText(): string {
  const toolLines = TOOLS.map(
    (tool) => `- \`${tool.name}\` — ${tool.title}`,
  ).join("\n");
  return `# One80Rx Agents

> Read-only public information API and remote MCP server for One80Rx, hosted at ${PUBLIC_BASE_URL}. ${DISCLAIMER}

This host is not the patient portal and it is not one80rx.com. It does not collect personal health information, take payment, or decide whether someone should receive a medication.

## Start here

- [Check eligibility with One80Rx](${ELIGIBILITY_URL})
- [One80Rx Learn](${LEARN_URL}) — educational guides
- [One80Rx](${MAIN_SITE_URL}) — the main site, operated separately

## API

- [OpenAPI document](${PUBLIC_BASE_URL}/openapi.json)
- [Treatments](${PUBLIC_BASE_URL}/api/v1/treatments)
- [How it works](${PUBLIC_BASE_URL}/api/v1/how-it-works)
- [FAQs](${PUBLIC_BASE_URL}/api/v1/faqs)
- [Educational resources](${PUBLIC_BASE_URL}/api/v1/resources)
- [Prescreen](${PUBLIC_BASE_URL}/api/v1/prescreen?age=18&state=FL) — age and a USPS code. All 50 states return available. DC and US territories return complete intake to confirm availability. Source: confirmed by One80Rx owner, Nov 27, 2026.
- [Intake link](${PUBLIC_BASE_URL}/api/v1/intake-link)

## MCP

Connect a Streamable HTTP client to \`${PUBLIC_BASE_URL}/mcp\`.

- [Server card](${PUBLIC_BASE_URL}/mcp/server-card)
- [AI catalog](${PUBLIC_BASE_URL}/.well-known/ai-catalog.json)

Tools:

${toolLines}

## Optional

- [robots.txt](${PUBLIC_BASE_URL}/robots.txt)
`;
}

export function robotsText(): string {
  const agents = [
    "*",
    "GPTBot",
    "ChatGPT-User",
    "OAI-SearchBot",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Google-Extended",
    "Applebot-Extended",
    "Amazonbot",
    "CCBot",
    "Bytespider",
  ];
  return `${agents
    .map((agent) => `User-agent: ${agent}\nAllow: /\n`)
    .join("\n")}# AI crawlers may read this host.\n`;
}

export function entityTag(body: string): string {
  const hash = createHash("sha256").update(body).digest("hex").slice(0, 32);
  return `"${hash}"`;
}
