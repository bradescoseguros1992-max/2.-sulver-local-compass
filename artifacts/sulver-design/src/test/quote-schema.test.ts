import { describe, expect, it } from "vitest";
import { quoteSchema } from "@/lib/quote.schema";

const valid = { name: "Maria Silva", phone: "(11) 91234-5678", email: "maria@exemplo.com" };

describe("quote form required fields", () => {
  it("accepts name, phone and email", () => {
    expect(quoteSchema.safeParse(valid).success).toBe(true);
  });
  it("requires a name", () => {
    expect(quoteSchema.safeParse({ ...valid, name: "" }).success).toBe(false);
  });
  it("requires a phone with area code", () => {
    expect(quoteSchema.safeParse({ ...valid, phone: "91234" }).success).toBe(false);
  });
  it("requires a valid email", () => {
    expect(quoteSchema.safeParse({ ...valid, email: "maria" }).success).toBe(false);
  });
});
