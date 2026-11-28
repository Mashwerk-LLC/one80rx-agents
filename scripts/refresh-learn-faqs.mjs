/**
 * Rebuild data/faqs.json from FAQPage JSON-LD on the Learn guide URLs
 * listed in data/resources.json, then append the program FAQs copied
 * from the public treatment pages.
 *
 * Drops any Learn FAQ whose question or answer matches the banned-term
 * list. Does not invent questions.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const resources = JSON.parse(
  readFileSync(join(root, "data/resources.json"), "utf8"),
);

const BANNED =
  /\b(ozempic|wegovy|rybelsus|mounjaro|zepbound|saxenda|victoza|trulicity|byetta|bydureon|adlyxin|contrave|qsymia|phentermine|adipex|viagra|cialis|levitra|vyleesi)\b|\$|\bpricing\b|\bflat-rate\b|\/mo\b/i;

const programFaqs = [
  {
    id: "program-structure",
    origin: "one80rx.com",
    question: "How is a One80Rx program structured?",
    answer:
      "Every program begins with an online consultation. If your provider authorizes treatment, your protocol is prepared by a partner compounding pharmacy and delivered direct to your door, with structured check-ins and direct messaging access to your provider throughout.",
    sourceUrls: [
      "https://one80rx.com/treatments/semaglutide",
      "https://one80rx.com/treatments/tirzepatide",
      "https://one80rx.com/treatments/glp-1-microdose",
    ],
  },
  {
    id: "where-we-operate",
    origin: "one80rx.com",
    question: "Where do you operate?",
    answer:
      "One80Rx operates via telehealth across the states where we operate.",
    sourceUrls: [
      "https://one80rx.com/treatments/semaglutide",
      "https://one80rx.com/treatments/tirzepatide",
      "https://one80rx.com/treatments/glp-1-microdose",
    ],
    note: "The public answer does not list states. Availability has to be confirmed in the intake.",
  },
  {
    id: "who-reviews",
    origin: "one80rx.com",
    question: "Who reviews my consultation?",
    answer:
      "Your consultation is reviewed and authorized by a licensed provider. Every patient receives consistent, licensed clinical care with direct messaging access.",
    sourceUrls: [
      "https://one80rx.com/treatments/semaglutide",
      "https://one80rx.com/treatments/tirzepatide",
      "https://one80rx.com/treatments/glp-1-microdose",
    ],
  },
  {
    id: "information-private",
    origin: "one80rx.com",
    question: "Is my information private?",
    answer:
      "Yes. One80Rx is HIPAA compliant. Your medical information is shared only with your assigned provider and the dispensing pharmacy. We never sell or share your data.",
    sourceUrls: [
      "https://one80rx.com/treatments/semaglutide",
      "https://one80rx.com/treatments/tirzepatide",
      "https://one80rx.com/treatments/glp-1-microdose",
    ],
    additionalContext: {
      text: "The HIPAA Notice says that although One80Rx LLC is not technically a Covered Entity under HIPAA, One80Rx LLC has voluntarily elected to substantially comply with the privacy and security standards established by HIPAA.",
      sourceUrl: "https://one80rx.com/hipaa",
    },
  },
];

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

async function loadFaqs(url) {
  const response = await fetch(url, {
    headers: { "user-agent": "one80rx-agents-faq-refresh" },
    redirect: "follow",
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${url}`);
  }
  const html = await response.text();
  const faqs = [];
  const pattern =
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  for (const match of html.matchAll(pattern)) {
    let data;
    try {
      data = JSON.parse(match[1]);
    } catch {
      continue;
    }
    const nodes = Array.isArray(data) ? data : [data];
    for (const node of nodes) {
      if (node?.["@type"] !== "FAQPage") continue;
      for (const entity of node.mainEntity ?? []) {
        const question = String(entity?.name ?? "").trim();
        const answer = String(entity?.acceptedAnswer?.text ?? "").trim();
        if (question && answer) faqs.push({ question, answer });
      }
    }
  }
  return faqs;
}

const learnFaqs = [];
const dropped = [];
const seen = new Set();

for (const resource of resources.resources) {
  const found = await loadFaqs(resource.url);
  for (const faq of found) {
    const key = `${resource.slug}::${faq.question}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (BANNED.test(`${faq.question} ${faq.answer}`)) {
      dropped.push({ slug: resource.slug, question: faq.question });
      continue;
    }
    learnFaqs.push({
      id: `${resource.slug}--${slugify(faq.question)}`,
      origin: "learn.one80rx.com",
      question: faq.question,
      answer: faq.answer,
      sourceUrls: [resource.url],
      resourceSlug: resource.slug,
    });
  }
  console.log(`${found.length} faqs  ${resource.url}`);
}

const document = {
  reviewedOn: new Date().toISOString().slice(0, 10),
  disclaimer:
    "Answers from One80Rx Learn are copied from FAQPage structured data on the linked guide. Program answers are copied from the public treatment pages. A licensed provider decides whether any treatment is appropriate. These answers are not medical advice.",
  omittedProgramQuestions:
    "Two questions shown on the treatment pages were left out of this file because they discuss charges or cancellation billing.",
  faqs: [...programFaqs, ...learnFaqs],
};

if (dropped.length) {
  console.error("Dropped banned FAQs", dropped);
}

writeFileSync(
  join(root, "data/faqs.json"),
  `${JSON.stringify(document, null, 2)}\n`,
);
console.log(`Wrote ${document.faqs.length} FAQs, dropped ${dropped.length}`);
