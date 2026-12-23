import { describe, expect, it } from "vitest";
import { whatsappNumber, whatsappUrl } from "@/lib/contact";

describe("WhatsApp contact", () => {
  it("opens the owner's Brazilian number with country code", () => {
    expect(whatsappNumber).toBe("5547997311348");
    expect(new URL(whatsappUrl).pathname).toBe("/5547997311348");
  });
});
