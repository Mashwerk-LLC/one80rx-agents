import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { TOOLS } from "../lib/tool-catalog";

const origin = process.env.MCP_ORIGIN ?? "http://127.0.0.1:4317";

function textOf(result: { content?: Array<{ type: string; text?: string }>; isError?: boolean }) {
  const block = result.content?.find((item) => item.type === "text");
  return block?.text ?? "";
}

async function main() {
  const client = new Client({ name: "one80rx-smoke", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL("/mcp", `${origin}/`));
  await client.connect(transport);

  const listed = await client.listTools();
  const names = listed.tools.map((tool) => tool.name).sort();
  const expected = TOOLS.map((tool) => tool.name).sort();
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    throw new Error(`Tool list mismatch: ${names.join(", ")}`);
  }
  for (const tool of listed.tools) {
    if (tool.annotations?.readOnlyHint !== true) {
      throw new Error(`${tool.name} is missing readOnlyHint`);
    }
  }

  const calls: Array<{ name: string; arguments: Record<string, unknown> }> = [
    { name: "list_treatments", arguments: {} },
    { name: "get_treatment", arguments: { slug: "semaglutide" } },
    { name: "get_treatment", arguments: { slug: "tirzepatide" } },
    { name: "get_treatment", arguments: { slug: "glp-1-microdose" } },
    { name: "get_treatment", arguments: { slug: "peptides" } },
    { name: "how_it_works", arguments: {} },
    { name: "get_faqs", arguments: {} },
    { name: "list_resources", arguments: {} },
    { name: "eligibility_prescreen", arguments: { age: 34, state: "FL" } },
    { name: "eligibility_prescreen", arguments: { age: 17, state: "CA" } },
    { name: "get_intake_link", arguments: {} },
    { name: "get_intake_link", arguments: { protocol: "semaglutide" } },
    { name: "get_intake_link", arguments: { protocol: "tirzepatide" } },
    { name: "get_intake_link", arguments: { protocol: "glp-1-microdose" } },
    { name: "get_intake_link", arguments: { protocol: "trt_glp1_oral" } },
  ];

  for (const call of calls) {
    const result = await client.callTool(call);
    if (result.isError) {
      throw new Error(`${call.name} failed: ${textOf(result)}`);
    }
    const text = textOf(result);
    if (!text.includes("licensed provider")) {
      throw new Error(`${call.name} response did not mention a licensed provider`);
    }
    console.log("ok", call.name, call.arguments.protocol ?? call.arguments.slug ?? call.arguments.age ?? "");
  }

  const adult = JSON.parse(
    textOf(await client.callTool({
      name: "eligibility_prescreen",
      arguments: { age: 40, state: "NY" },
    })),
  );
  if (adult.data.availability !== "available") {
    throw new Error(`Expected NY to be available, got ${adult.data.availability}`);
  }
  if (adult.data.source !== "confirmed by One80Rx owner, Nov 27, 2026") {
    throw new Error("Missing owner confirmation source");
  }

  const district = JSON.parse(
    textOf(await client.callTool({
      name: "eligibility_prescreen",
      arguments: { age: 40, state: "DC" },
    })),
  );
  if (district.data.availability !== "complete intake to confirm availability") {
    throw new Error(`Expected DC to stay unconfirmed, got ${district.data.availability}`);
  }

  const rejected = await client.callTool({
    name: "get_intake_link",
    arguments: { protocol: "not-a-real-protocol" },
  });
  if (!rejected.isError) throw new Error("Unknown protocol was accepted");

  const leaked = "free-text-symptom-should-not-echo";
  let leakedResult: { isError?: boolean; content?: Array<{ type: string; text?: string }> };
  try {
    leakedResult = await client.callTool({
      name: "get_intake_link",
      arguments: { protocol: leaked },
    });
  } catch (error) {
    leakedResult = { isError: true, content: [{ type: "text", text: String(error) }] };
  }
  const leakedText = textOf(leakedResult);
  if (leakedText.includes(leaked)) {
    throw new Error("Rejected protocol was echoed back");
  }

  await client.close();
  console.log("MCP smoke passed");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
