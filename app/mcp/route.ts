import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { MCP_INSTRUCTIONS, SERVER_NAME, SERVER_VERSION } from "@/lib/constants";
import { verifiedProtocols } from "@/lib/data";
import { PublicError } from "@/lib/errors";
import {
  clientKey,
  consumeRateLimit,
  jsonResponse,
  logRequest,
  optionsResponse,
  withCors,
} from "@/lib/http";
import {
  getHowItWorks,
  getTreatment,
  intakeLink,
  listFaqs,
  listResources,
  listTreatments,
  prescreen,
} from "@/lib/service";
import { READ_ONLY_ANNOTATIONS, TOOLS } from "@/lib/tool-catalog";

const METHODS = "GET, POST, DELETE, OPTIONS";
const protocolValues = verifiedProtocols() as [string, ...string[]];

function describe(name: (typeof TOOLS)[number]["name"]) {
  const tool = TOOLS.find((item) => item.name === name);
  if (!tool) throw new Error(`Missing tool catalog entry for ${name}`);
  return {
    title: tool.title,
    description: tool.description,
    annotations: READ_ONLY_ANNOTATIONS,
  };
}

function ok(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

function fail(error: unknown) {
  const message =
    error instanceof PublicError
      ? error.message
      : "The tool could not complete the request.";
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: JSON.stringify({ error: { message } }) }],
  };
}

const mcp = createMcpHandler(
  (server) => {
    server.registerTool(
      "list_treatments",
      { ...describe("list_treatments"), inputSchema: z.object({}).strict() },
      async () => ok(listTreatments()),
    );
    server.registerTool(
      "get_treatment",
      {
        ...describe("get_treatment"),
        inputSchema: z.object({ slug: z.string().regex(/^[a-z0-9-]+$/) }).strict(),
      },
      async ({ slug }) => {
        try {
          return ok(getTreatment(slug));
        } catch (error) {
          return fail(error);
        }
      },
    );
    server.registerTool(
      "how_it_works",
      { ...describe("how_it_works"), inputSchema: z.object({}).strict() },
      async () => ok(getHowItWorks()),
    );
    server.registerTool(
      "get_faqs",
      { ...describe("get_faqs"), inputSchema: z.object({}).strict() },
      async () => ok(listFaqs()),
    );
    server.registerTool(
      "list_resources",
      { ...describe("list_resources"), inputSchema: z.object({}).strict() },
      async () => ok(listResources()),
    );
    server.registerTool(
      "eligibility_prescreen",
      {
        ...describe("eligibility_prescreen"),
        inputSchema: z
          .object({
            age: z.number().int().min(0).max(120),
            state: z.string().regex(/^[A-Za-z]{2}$/),
          })
          .strict(),
      },
      async ({ age, state }) => {
        try {
          return ok(prescreen(age, state));
        } catch (error) {
          return fail(error);
        }
      },
    );
    server.registerTool(
      "get_intake_link",
      {
        ...describe("get_intake_link"),
        inputSchema: z
          .object({
            protocol: z.enum(protocolValues).optional(),
          })
          .strict(),
      },
      async ({ protocol }) => {
        try {
          return ok(intakeLink(protocol));
        } catch (error) {
          return fail(error);
        }
      },
    );
  },
  {
    serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
    instructions: MCP_INSTRUCTIONS,
  },
);

async function protectedMcp(request: Request) {
  const started = Date.now();
  const limit = consumeRateLimit(clientKey(request));
  if (limit.limited) {
    logRequest({ method: request.method, path: "/mcp", status: 429, ms: Date.now() - started });
    return withCors(
      jsonResponse(
        { error: { code: "rate_limited", message: "Too many requests. Try again shortly." } },
        429,
        "private",
        { "retry-after": String(limit.retryAfter) },
      ),
      METHODS,
    );
  }
  const response = await mcp(request);
  logRequest({
    method: request.method,
    path: "/mcp",
    status: response.status,
    ms: Date.now() - started,
  });
  return withCors(response, METHODS);
}

export {
  protectedMcp as DELETE,
  protectedMcp as GET,
  protectedMcp as POST,
};

export function OPTIONS() {
  return optionsResponse(METHODS);
}
