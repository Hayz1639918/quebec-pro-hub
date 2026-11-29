import { describe, expect, it } from "vitest";
import { pickLanguage } from "../useBilingual";

describe("pickLanguage", () => {
  it("retourne le français par défaut", () => {
    expect(pickLanguage("fr", "Bonjour", "Hello")).toBe("Bonjour");
    expect(pickLanguage(undefined, "Bonjour", "Hello")).toBe("Bonjour");
  });
  it("retourne l'anglais pour en et en-CA", () => {
    expect(pickLanguage("en", "Bonjour", "Hello")).toBe("Hello");
    expect(pickLanguage("en-CA", "Bonjour", "Hello")).toBe("Hello");
  });
});
