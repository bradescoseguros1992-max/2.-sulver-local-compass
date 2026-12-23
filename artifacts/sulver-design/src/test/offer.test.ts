import { describe, expect, it } from "vitest";
import { offer } from "@/lib/offer";

describe("Commercial commitments", () => {
  it("charges zero commission per order", () => {
    expect(offer.commissionPercent).toBe(0);
  });
  it("offers model personalization within 48 hours", () => {
    expect(offer.personalizationHours).toBe(48);
  });
});
