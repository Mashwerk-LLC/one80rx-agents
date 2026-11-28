import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET as intakeGet } from "../app/api/v1/intake-link/route";
import { GET as prescreenGet } from "../app/api/v1/prescreen/route";
import { AVAILABILITY_INSTRUCTION } from "../lib/constants";
import { resetRateLimitForTests } from "../lib/http";
import { getHowItWorks, getTreatment, intakeLink, listTreatments, prescreen } from "../lib/service";
import { PublicError } from "../lib/errors";
import { UNCONFIRMED_JURISDICTIONS, US_STATES } from "../lib/states";

describe("treatments", () => {
  it("lists every public treatment and loads one", () => {
    const listed = listTreatments().data.treatments;
    assert.ok(listed.length >= 4);
    for (const item of listed) {
      const detail = getTreatment(item.slug);
      assert.match(detail.disclaimer, /licensed provider/i);
      assert.ok(detail.data.sourceUrls.length > 0);
    }
  });

  it("rejects an unknown slug without echoing odd input", () => {
    assert.throws(() => getTreatment("not-a-treatment"), (error: unknown) => {
      assert.ok(error instanceof PublicError);
      assert.equal(error.status, 404);
      return true;
    });
  });
});

describe("prescreen", () => {
  it("returns available for every US state", () => {
    assert.equal(US_STATES.length, 50);
    const codes = US_STATES.map((item) => item.code);
    assert.equal(new Set(codes).size, 50);
    assert.equal(codes.includes("DC"), false);
    for (const item of US_STATES) {
      const result = prescreen(30, item.code.toLowerCase());
      assert.equal(result.data.availability, "available", item.code);
      assert.equal(result.data.state, item.code);
      assert.equal(result.data.source, "confirmed by One80Rx owner, Nov 27, 2026");
    }
    const listed = getHowItWorks().data.availability.states;
    assert.deepEqual(listed.map((item: { code: string }) => item.code), codes);
  });

  it("asks for intake in DC and the territories", () => {
    for (const item of UNCONFIRMED_JURISDICTIONS) {
      const result = prescreen(40, item.code);
      assert.equal(result.data.availability, AVAILABILITY_INSTRUCTION, item.code);
      assert.equal(result.data.source, "confirmed by One80Rx owner, Nov 27, 2026");
    }
  });

  it("stops under 18", () => {
    const result = prescreen(17, "CA");
    assert.equal(result.data.ageEligible, false);
    assert.equal(result.data.availability, "not_eligible_age");
    assert.equal(result.data.intakeUrl, null);
  });

  it("rejects a full state name", () => {
    assert.throws(() => prescreen(30, "Florida"), (error: unknown) => {
      assert.ok(error instanceof PublicError);
      assert.equal(error.status, 400);
      assert.equal(error.message.includes("Florida"), false);
      return true;
    });
  });
});

describe("intake link", () => {
  it("returns the bare eligibility URL", () => {
    assert.equal(intakeLink().data.url, "https://one80rx.com/eligibility");
  });

  it("adds only verified protocols", () => {
    assert.equal(
      intakeLink("trt_glp1_oral").data.url,
      "https://one80rx.com/eligibility?protocol=trt_glp1_oral",
    );
    assert.throws(() => intakeLink("not-a-real-protocol"), PublicError);
  });
});

describe("http handlers", () => {
  it("does not echo free text from the query string", async () => {
    resetRateLimitForTests();
    const secret = "free-text-symptom-should-not-echo";
    const prescreen = await prescreenGet(
      new Request(
        `http://127.0.0.1/api/v1/prescreen?age=40&state=NY&notes=${secret}`,
      ),
    );
    const prescreenBody = await prescreen.text();
    assert.equal(prescreen.status, 200);
    assert.equal(prescreenBody.includes(secret), false);
    assert.equal(prescreen.headers.get("access-control-allow-origin"), "*");

    const intake = await intakeGet(
      new Request(`http://127.0.0.1/api/v1/intake-link?protocol=${secret}`),
    );
    const intakeBody = await intake.text();
    assert.equal(intake.status, 400);
    assert.equal(intakeBody.includes(secret), false);
  });
});
