export const SERVER_NAME = "com.one80rx/treatments";
export const SERVER_VERSION = "1.0.2";
export const SERVER_TITLE = "One80Rx Treatments";
export const SERVER_DESCRIPTION =
  "Read-only One80Rx treatment facts for AI agents. Not medical advice.";

/** PNG served by the main site. Dimensions checked against the file: 220×212. */
export const SERVER_ICON = {
  src: "https://one80rx.com/icon.png",
  mimeType: "image/png",
  sizes: ["220x212"],
} as const;

export const PUBLIC_BASE_URL = (
  process.env.PUBLIC_BASE_URL ?? "https://agents.one80rx.com"
).replace(/\/$/, "");

export const ELIGIBILITY_URL = "https://one80rx.com/eligibility";
export const LEARN_URL = "https://learn.one80rx.com";
export const MAIN_SITE_URL = "https://one80rx.com";

export const DISCLAIMER =
  "A licensed provider decides whether any treatment is appropriate. This is general information from public One80Rx pages, not medical advice, a diagnosis, or a prescription.";

export const AVAILABILITY_INSTRUCTION =
  "complete intake to confirm availability";

export const RATE_LIMIT_PER_MINUTE = 60;

export const MCP_INSTRUCTIONS = [
  "You are connected to a read-only public information server for One80Rx.",
  "Use generic medication names only. Do not introduce brand names, prices, or promised results.",
  "A licensed provider decides whether any treatment is appropriate. Do not tell someone they qualify for a medication.",
  "Do not collect or repeat symptoms, names, contact details, or other personal health information.",
  "One80Rx operates in all 50 US states, confirmed by the One80Rx owner on Nov 27, 2026. For DC and US territories, say to complete intake to confirm availability. State alone does not mean a person qualifies for a medication.",
  "Send people to the eligibility URL from get_intake_link. Add a protocol query only for the verified values that tool accepts.",
].join(" ");
