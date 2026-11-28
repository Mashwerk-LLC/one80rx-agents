export type Treatment = {
  slug: string;
  name: string;
  kind: "medication" | "protocol" | "catalog";
  form: string | null;
  summary: string;
  whatItIs: string;
  mechanismNotes: string[];
  process: string[];
  safetyNotes: string[];
  intakeProtocol: string | null;
  assessmentUrl: string;
  sourceUrls: string[];
  relatedResourceSlugs: string[];
  catalogSlugs?: string[];
};

export type Resource = {
  slug: string;
  title: string;
  summary: string;
  url: string;
  offeredAsTreatment: boolean;
};

export type Faq = {
  id: string;
  origin: string;
  question: string;
  answer: string;
  sourceUrls: string[];
  resourceSlug?: string;
  note?: string;
  additionalContext?: { text: string; sourceUrl: string };
};

export type ProtocolRecord = {
  protocol: string;
  label: string;
  treatmentSlug: string;
  verification: string;
};
