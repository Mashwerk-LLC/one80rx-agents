import { AVAILABILITY_INSTRUCTION, DISCLAIMER, ELIGIBILITY_URL } from "@/lib/constants";
import {
  faqDisclaimer,
  faqReviewedOn,
  faqs,
  findTreatment,
  howItWorks,
  isVerifiedProtocol,
  protocolNote,
  protocols,
  resourceDisclaimer,
  resourceReviewedOn,
  resources,
  treatmentReviewedOn,
  treatments,
  verifiedProtocols,
} from "@/lib/data";
import { PublicError } from "@/lib/errors";
import { normalizeStateCode } from "@/lib/states";

export type Envelope<T> = {
  disclaimer: string;
  reviewedOn: string;
  data: T;
};

function envelope<T>(reviewedOn: string, data: T, disclaimer = DISCLAIMER): Envelope<T> {
  return { disclaimer, reviewedOn, data };
}

export function listTreatments() {
  return envelope(treatmentReviewedOn, {
    treatments: treatments.map((item) => ({
      slug: item.slug,
      name: item.name,
      kind: item.kind,
      summary: item.summary,
      intakeProtocol: item.intakeProtocol,
      assessmentUrl: item.assessmentUrl,
      sourceUrls: item.sourceUrls,
    })),
  });
}

export function getTreatment(slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new PublicError(
      400,
      "invalid_input",
      "Treatment slug must use lowercase letters, numbers, and hyphens.",
    );
  }
  const treatment = findTreatment(slug);
  if (!treatment) {
    throw new PublicError(
      404,
      "not_found",
      "Unknown treatment. List treatments to see the public slugs.",
    );
  }
  return envelope(treatmentReviewedOn, treatment);
}

export function getHowItWorks() {
  return envelope(howItWorks.reviewedOn, howItWorks);
}

export function listFaqs() {
  return envelope(faqReviewedOn, { faqs }, faqDisclaimer);
}

export function listResources() {
  return envelope(
    resourceReviewedOn,
    { resources },
    resourceDisclaimer,
  );
}

export function prescreen(age: number, state: string) {
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    throw new PublicError(
      400,
      "invalid_input",
      "Age must be a whole number from 0 through 120.",
    );
  }
  const stateCode = normalizeStateCode(state);
  if (!stateCode || state.trim().length !== 2) {
    throw new PublicError(
      400,
      "invalid_input",
      "State must be a two-letter US state or DC code. This check does not confirm availability.",
    );
  }

  const sources = [
    "https://one80rx.com/terms",
    "https://one80rx.com/contact",
  ];

  if (age < 18) {
    return envelope(howItWorks.reviewedOn, {
      ageEligible: false,
      state: stateCode,
      availability: "not_eligible_age" as const,
      message:
        "The public Terms of Use say the platform is not for anyone under 18. This check is not a clinical decision.",
      intakeUrl: null,
      sourceUrls: ["https://one80rx.com/terms"],
    });
  }

  return envelope(howItWorks.reviewedOn, {
    ageEligible: true,
    state: stateCode,
    availability: "unconfirmed" as const,
    message: `One80Rx says it operates in the states where it is licensed, and the public pages do not list those states. ${AVAILABILITY_INSTRUCTION}.`,
    intakeUrl: ELIGIBILITY_URL,
    sourceUrls: sources,
  });
}

export function intakeLink(protocol?: string) {
  if (protocol === undefined || protocol === "") {
    return envelope(treatmentReviewedOn, {
      url: ELIGIBILITY_URL,
      protocol: null,
      note: protocolNote,
    });
  }
  if (!isVerifiedProtocol(protocol)) {
    throw new PublicError(
      400,
      "invalid_protocol",
      `That protocol is not a verified intake value. Omit it for ${ELIGIBILITY_URL}, or use one of: ${verifiedProtocols().join(", ")}.`,
    );
  }
  const match = protocols.find((item) => item.protocol === protocol);
  const url = `${ELIGIBILITY_URL}?protocol=${protocol}`;
  return envelope(treatmentReviewedOn, {
    url,
    protocol,
    label: match?.label ?? protocol,
    treatmentSlug: match?.treatmentSlug ?? null,
    verification: match?.verification ?? null,
  });
}
