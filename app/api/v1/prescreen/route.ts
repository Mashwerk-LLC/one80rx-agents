import { handleGet, optionsResponse } from "@/lib/http";
import { PublicError } from "@/lib/errors";
import { prescreen } from "@/lib/service";

export function GET(request: Request) {
  return handleGet(request, {
    cache: "private",
    run: () => {
      const url = new URL(request.url);
      const ageRaw = url.searchParams.get("age");
      const stateRaw = url.searchParams.get("state");
      if (ageRaw === null || stateRaw === null) {
        throw new PublicError(
          400,
          "invalid_input",
          "age and state are required. Send age as a whole number and state as a two-letter USPS code.",
        );
      }
      if (!/^\d{1,3}$/.test(ageRaw)) {
        throw new PublicError(
          400,
          "invalid_input",
          "Age must be a whole number from 0 through 120.",
        );
      }
      return prescreen(Number(ageRaw), stateRaw);
    },
  });
}

export function OPTIONS() {
  return optionsResponse("GET, OPTIONS");
}
