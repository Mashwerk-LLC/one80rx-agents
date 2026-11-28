import faqsFile from "@/data/faqs.json";
import howItWorksFile from "@/data/how-it-works.json";
import protocolsFile from "@/data/protocols.json";
import resourcesFile from "@/data/resources.json";
import treatmentsFile from "@/data/treatments.json";
import type { Faq, ProtocolRecord, Resource, Treatment } from "@/lib/types";

export const treatments = treatmentsFile.treatments as Treatment[];
export const treatmentReviewedOn = treatmentsFile.reviewedOn;
export const howItWorks = howItWorksFile;
export const resources = resourcesFile.resources as Resource[];
export const resourceReviewedOn = resourcesFile.reviewedOn;
export const resourceDisclaimer = resourcesFile.disclaimer;
export const faqs = faqsFile.faqs as Faq[];
export const faqReviewedOn = faqsFile.reviewedOn;
export const faqDisclaimer = faqsFile.disclaimer;
export const protocols = protocolsFile.protocols as ProtocolRecord[];
export const protocolNote = protocolsFile.note;

const treatmentBySlug = new Map(treatments.map((item) => [item.slug, item]));
const resourceBySlug = new Map(resources.map((item) => [item.slug, item]));
const protocolSet = new Set(protocols.map((item) => item.protocol));

export function findTreatment(slug: string): Treatment | undefined {
  return treatmentBySlug.get(slug);
}

export function findResource(slug: string): Resource | undefined {
  return resourceBySlug.get(slug);
}

export function isVerifiedProtocol(value: string): boolean {
  return protocolSet.has(value);
}

export function verifiedProtocols(): string[] {
  return protocols.map((item) => item.protocol);
}
