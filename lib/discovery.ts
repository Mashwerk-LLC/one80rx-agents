import { createHash } from "node:crypto";
import {
  DISCLAIMER,
  ELIGIBILITY_URL,
  LEARN_URL,
  MAIN_SITE_URL,
  MCP_INSTRUCTIONS,
  PUBLIC_BASE_URL,
  SERVER_DESCRIPTION,
  SERVER_ICON,
  SERVER_NAME,
  SERVER_TITLE,
  SERVER_VERSION,
} from "@/lib/constants";
import {
  faqDisclaimer,
  faqReviewedOn,
  faqs,
  howItWorks,
  protocolNote,
  protocols,
  resourceDisclaimer,
  resourceReviewedOn,
  resources,
  treatmentReviewedOn,
  treatments,
} from "@/lib/data";
import { READ_ONLY_ANNOTATIONS, TOOLS } from "@/lib/tool-catalog";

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
- [Well-known server card](${PUBLIC_BASE_URL}/.well-known/mcp/server-card.json)
- [AI catalog](${PUBLIC_BASE_URL}/.well-known/ai-catalog.json)
- [A2A agent card](${PUBLIC_BASE_URL}/.well-known/agent-card.json)

Tools:

${toolLines}

## Optional

- [llms-full.txt](${PUBLIC_BASE_URL}/llms-full.txt)
- [sitemap.xml](${PUBLIC_BASE_URL}/sitemap.xml)
- [robots.txt](${PUBLIC_BASE_URL}/robots.txt)
`;
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function latestReviewedOn(): string {
  return [treatmentReviewedOn, howItWorks.reviewedOn, resourceReviewedOn, faqReviewedOn]
    .sort()
    .at(-1)!;
}

export function publicSitemapUrls(): string[] {
  return [
    `${PUBLIC_BASE_URL}/`,
    `${PUBLIC_BASE_URL}/llms.txt`,
    `${PUBLIC_BASE_URL}/llms-full.txt`,
    `${PUBLIC_BASE_URL}/openapi.json`,
    `${PUBLIC_BASE_URL}/robots.txt`,
    `${PUBLIC_BASE_URL}/sitemap.xml`,
    `${PUBLIC_BASE_URL}/.well-known/ai-catalog.json`,
    `${PUBLIC_BASE_URL}/.well-known/agent-card.json`,
    `${PUBLIC_BASE_URL}/.well-known/mcp/server-card.json`,
    `${PUBLIC_BASE_URL}/mcp/server-card`,
    `${PUBLIC_BASE_URL}/api/v1/treatments`,
    ...treatments.map((item) => `${PUBLIC_BASE_URL}/api/v1/treatments/${item.slug}`),
    `${PUBLIC_BASE_URL}/api/v1/how-it-works`,
    `${PUBLIC_BASE_URL}/api/v1/faqs`,
    `${PUBLIC_BASE_URL}/api/v1/resources`,
    `${PUBLIC_BASE_URL}/api/v1/intake-link`,
  ];
}

export function sitemapXml(): string {
  const lastmod = latestReviewedOn();
  const urls = publicSitemapUrls()
    .map(
      (loc) => `  <url>
    <loc>${xmlEscape(loc)}</loc>
    <lastmod>${xmlEscape(lastmod)}</lastmod>
  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

export function agentCard() {
  return {
    name: SERVER_TITLE,
    description: `${SERVER_DESCRIPTION} ${DISCLAIMER} This host publishes a read-only HTTP API and MCP server. It does not implement A2A task execution.`,
    version: SERVER_VERSION,
    provider: {
      organization: howItWorks.contact.organization,
      url: MAIN_SITE_URL,
    },
    documentationUrl: `${PUBLIC_BASE_URL}/llms.txt`,
    iconUrl: SERVER_ICON.src,
    supportedInterfaces: [
      {
        url: `${PUBLIC_BASE_URL}/api/v1`,
        protocolBinding: "HTTP+JSON",
        protocolVersion: "1.0",
      },
      {
        url: `${PUBLIC_BASE_URL}/mcp`,
        protocolBinding: "MCP",
        protocolVersion: "1.0",
      },
    ],
    capabilities: {
      streaming: false,
      pushNotifications: false,
      extendedAgentCard: false,
      extensions: [
        {
          uri: `${PUBLIC_BASE_URL}/mcp`,
          description: `Read-only MCP server ${SERVER_NAME} over Streamable HTTP. No token is required.`,
          required: false,
          params: {
            serverName: SERVER_NAME,
            transport: "streamable-http",
            serverCard: `${PUBLIC_BASE_URL}/mcp/server-card`,
            wellKnownServerCard: `${PUBLIC_BASE_URL}/.well-known/mcp/server-card.json`,
            llmsTxt: `${PUBLIC_BASE_URL}/llms.txt`,
            llmsFullTxt: `${PUBLIC_BASE_URL}/llms-full.txt`,
          },
        },
        {
          uri: ELIGIBILITY_URL,
          description:
            "Human eligibility handoff. A licensed provider decides whether any treatment is appropriate. This host does not collect personal health information.",
          required: false,
        },
      ],
    },
    defaultInputModes: ["application/json", "text/plain"],
    defaultOutputModes: ["application/json", "text/plain"],
    skills: [
      ...TOOLS.map((tool) => ({
        id: tool.name,
        name: tool.title,
        description: tool.description,
        tags: ["one80rx", "read-only", "treatments", tool.name],
        examples: skillExamples(tool.name),
      })),
      {
        id: "eligibility-handoff",
        name: "Eligibility handoff",
        description: `Send people to ${ELIGIBILITY_URL} for the human intake. A protocol query is added only for verified values. This host does not decide whether someone qualifies for a medication.`,
        tags: ["eligibility", "handoff", "read-only"],
        examples: [
          `Where should a person complete One80Rx eligibility? ${ELIGIBILITY_URL}`,
        ],
      },
    ],
  };
}

function skillExamples(name: (typeof TOOLS)[number]["name"]): string[] {
  switch (name) {
    case "list_treatments":
      return ["List the public One80Rx treatments by generic name."];
    case "get_treatment":
      return ["What does the public semaglutide page say this medication is?"];
    case "how_it_works":
      return ["How does a One80Rx request move from assessment to pharmacy fulfillment?"];
    case "get_faqs":
      return ["What questions are copied from the public One80Rx treatment pages?"];
    case "list_resources":
      return ["Which educational guides are published on One80Rx Learn?"];
    case "eligibility_prescreen":
      return ["For age 34 and state FL, what does the non-clinical prescreen return?"];
    case "get_intake_link":
      return [`Return the eligibility URL ${ELIGIBILITY_URL}.`];
  }
}

export function wellKnownMcpServerCard() {
  return {
    ...serverCard(),
    documentationUrl: `${PUBLIC_BASE_URL}/llms.txt`,
    repository: registryServerJson().repository,
    capabilities: {
      tools: {
        listChanged: true,
      },
    },
    authentication: {
      required: false,
      schemes: [] as string[],
    },
    instructions: MCP_INSTRUCTIONS,
    tools: TOOLS.map((tool) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
      annotations: { ...READ_ONLY_ANNOTATIONS },
    })),
  };
}

function bulletList(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

export function llmsFullText(): string {
  const treatmentSections = treatments
    .map((item) => {
      const related = item.relatedResourceSlugs
        .map((slug) => resources.find((resource) => resource.slug === slug))
        .filter((resource) => resource !== undefined);
      const lines = [
        `### ${item.name}`,
        "",
        `- Slug: \`${item.slug}\``,
        `- Kind: ${item.kind}`,
        item.form ? `- Form: ${item.form}` : null,
        `- Summary: ${item.summary}`,
        `- What it is: ${item.whatItIs}`,
        `- Assessment URL: ${item.assessmentUrl}`,
        item.intakeProtocol
          ? `- Verified intake protocol: \`${item.intakeProtocol}\``
          : "- Verified intake protocol: none. Use the assessment URL published for this entry.",
        `- Detail: ${PUBLIC_BASE_URL}/api/v1/treatments/${item.slug}`,
        `- Sources: ${item.sourceUrls.join(", ")}`,
        item.catalogSlugs?.length
          ? `- Catalog slugs: ${item.catalogSlugs.join(", ")}`
          : null,
        "",
        item.mechanismNotes.length ? "Mechanism notes from the public page:" : null,
        item.mechanismNotes.length ? bulletList(item.mechanismNotes) : null,
        "",
        "Process:",
        bulletList(item.process),
        "",
        "Safety notes published on the source page:",
        bulletList(item.safetyNotes),
      ];
      if (related.length > 0) {
        lines.push(
          "",
          "Related Learn guides:",
          related
            .map((resource) => `- [${resource.title}](${resource.url}) — ${resource.summary}`)
            .join("\n"),
        );
      }
      return lines.filter((line) => line !== null).join("\n");
    })
    .join("\n\n");

  const toolSections = TOOLS.map(
    (tool) => `### \`${tool.name}\`

${tool.title}. ${tool.description}

Annotations: readOnlyHint=${READ_ONLY_ANNOTATIONS.readOnlyHint}, destructiveHint=${READ_ONLY_ANNOTATIONS.destructiveHint}, idempotentHint=${READ_ONLY_ANNOTATIONS.idempotentHint}, openWorldHint=${READ_ONLY_ANNOTATIONS.openWorldHint}.`,
  ).join("\n\n");

  const protocolLines = protocols
    .map(
      (item) =>
        `- \`${item.protocol}\` — ${item.label} (\`${item.treatmentSlug}\`). ${item.verification}`,
    )
    .join("\n");

  const resourceLines = resources
    .map(
      (item) =>
        `- [${item.title}](${item.url}) — ${item.summary} Offered as treatment: ${item.offeredAsTreatment ? "yes" : "no"}.`,
    )
    .join("\n");

  const faqLines = faqs
    .map((item) => {
      const extra = item.additionalContext
        ? `\n  Additional context from ${item.additionalContext.sourceUrl}: ${item.additionalContext.text}`
        : "";
      const note = item.note ? `\n  Note: ${item.note}` : "";
      return `### ${item.question}

${item.answer}${note}${extra}

Sources: ${item.sourceUrls.join(", ")}`;
    })
    .join("\n\n");

  const stepLines = howItWorks.steps
    .map(
      (step) =>
        `${step.step}. ${step.title}. ${step.detail} Sources: ${step.sourceUrls.join(", ")}`,
    )
    .join("\n");

  return `# One80Rx Agents

> Read-only public information API and remote MCP server for One80Rx, hosted at ${PUBLIC_BASE_URL}. ${DISCLAIMER}

This file expands [${PUBLIC_BASE_URL}/llms.txt](${PUBLIC_BASE_URL}/llms.txt). Every treatment, process, FAQ, and tool description below is generated from this repository's public data files and tool catalog. It does not add prices, brand names, or outcome claims.

This host is not the patient portal and it is not one80rx.com. It does not collect personal health information, take payment, or decide whether someone should receive a medication.

Data reviewed on ${latestReviewedOn()}. Treatment file reviewed on ${treatmentReviewedOn}.

## When to use this

Use this host when an agent needs public One80Rx treatment facts, the published request process, verbatim FAQs, Learn guides, a non-clinical age and state prescreen, or the eligibility URL. Do not use it to diagnose, prescribe, collect symptoms, or decide that a person qualifies.

## Start here

- [Check eligibility with One80Rx](${ELIGIBILITY_URL})
- [One80Rx Learn](${LEARN_URL}) — educational guides
- [One80Rx](${MAIN_SITE_URL}) — the main site, operated separately
- [llms.txt](${PUBLIC_BASE_URL}/llms.txt)
- [A2A agent card](${PUBLIC_BASE_URL}/.well-known/agent-card.json)

## How One80Rx works

${howItWorks.summary}

${stepLines}

${howItWorks.platformRole.text}

Sources: ${howItWorks.platformRole.sourceUrls.join(", ")}

Age: ${howItWorks.ageRequirement.text}

Availability: ${howItWorks.availability.text} Source: ${howItWorks.availability.source}.

Contact published on the main site: ${howItWorks.contact.organization}, ${howItWorks.contact.email}, ${howItWorks.contact.phone}, ${howItWorks.contact.location}, ${howItWorks.contact.hours}.

## Treatments

Reviewed on ${treatmentReviewedOn}. ${DISCLAIMER}

${treatmentSections}

## Verified intake protocols

${protocolNote}

Eligibility URL: ${ELIGIBILITY_URL}

${protocolLines}

## API

Base URL: ${PUBLIC_BASE_URL}

- [OpenAPI document](${PUBLIC_BASE_URL}/openapi.json)
- GET ${PUBLIC_BASE_URL}/api/v1/treatments — list treatments
- GET ${PUBLIC_BASE_URL}/api/v1/treatments/{slug} — one treatment
- GET ${PUBLIC_BASE_URL}/api/v1/how-it-works — assessment, provider review, pharmacy fulfillment
- GET ${PUBLIC_BASE_URL}/api/v1/faqs — questions copied from the public sites, each with a source URL
- GET ${PUBLIC_BASE_URL}/api/v1/resources — One80Rx Learn guides
- GET ${PUBLIC_BASE_URL}/api/v1/prescreen?age=34&state=FL — age and a two-letter state code only
- GET ${PUBLIC_BASE_URL}/api/v1/intake-link — ${ELIGIBILITY_URL}
- GET ${PUBLIC_BASE_URL}/api/v1/intake-link?protocol=semaglutide — same URL with a verified protocol

GET responses send Access-Control-Allow-Origin: *. Prescreen accepts age and a USPS code only. It does not accept symptoms or other free text.

## MCP

Connect a Streamable HTTP client to \`${PUBLIC_BASE_URL}/mcp\`. No token is required.

Server identity: \`${SERVER_NAME}\` (${SERVER_TITLE}), version ${SERVER_VERSION}.

- [Server card](${PUBLIC_BASE_URL}/mcp/server-card)
- [Well-known server card](${PUBLIC_BASE_URL}/.well-known/mcp/server-card.json)
- [AI catalog](${PUBLIC_BASE_URL}/.well-known/ai-catalog.json)

${MCP_INSTRUCTIONS}

${toolSections}

## Educational resources

Reviewed on ${resourceReviewedOn}. ${resourceDisclaimer}

${resourceLines}

## FAQs

Reviewed on ${faqReviewedOn}. ${faqDisclaimer}

${faqLines}

## Eligibility handoff

Send people to ${ELIGIBILITY_URL}. Add \`?protocol=\` only for ${protocols.map((item) => item.protocol).join(", ")}. Any other value is rejected. A licensed provider decides whether any treatment is appropriate. Completing intake is how a person asks for that review. This host does not say that anyone qualifies.

## Discovery

- [llms.txt](${PUBLIC_BASE_URL}/llms.txt)
- [llms-full.txt](${PUBLIC_BASE_URL}/llms-full.txt)
- [sitemap.xml](${PUBLIC_BASE_URL}/sitemap.xml)
- [robots.txt](${PUBLIC_BASE_URL}/robots.txt)
- [A2A agent card](${PUBLIC_BASE_URL}/.well-known/agent-card.json)
- [MCP server card](${PUBLIC_BASE_URL}/.well-known/mcp/server-card.json)
- [AI catalog](${PUBLIC_BASE_URL}/.well-known/ai-catalog.json)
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
    .join("\n")}Sitemap: ${PUBLIC_BASE_URL}/sitemap.xml
# AI crawlers may read this host.
`;
}

export function entityTag(body: string): string {
  const hash = createHash("sha256").update(body).digest("hex").slice(0, 32);
  return `"${hash}"`;
}
