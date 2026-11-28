import statesFile from "@/data/states.json";
import { AVAILABILITY_INSTRUCTION } from "@/lib/constants";

export const STATE_COVERAGE_SOURCE = statesFile.source;

export const US_STATES = statesFile.states;
export const UNCONFIRMED_JURISDICTIONS = statesFile.unconfirmed;

const SERVED = new Set(US_STATES.map((item) => item.code));
const UNCONFIRMED = new Set(UNCONFIRMED_JURISDICTIONS.map((item) => item.code));

export type CoverageStatus = "available" | typeof AVAILABILITY_INSTRUCTION;

export function classifyJurisdiction(value: string): {
  code: string;
  availability: CoverageStatus;
} | null {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  if (SERVED.has(code)) return { code, availability: "available" };
  if (UNCONFIRMED.has(code)) {
    return { code, availability: AVAILABILITY_INSTRUCTION };
  }
  return null;
}
