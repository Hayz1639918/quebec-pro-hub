import { describe, expect, it } from "vitest";
import { invoiceTaxLines } from "../quebec-tax";

describe("invoiceTaxLines", () => {
  it("affiche la TPS et la TVQ séparément avec les numéros", () => {
    const lines = invoiceTaxLines({ amount: 1000, tax: 149.75, gst: 50, qst: 99.75, gst_number: "123456789RT0001", qst_number: "1234567890TQ0001" });
    expect(lines).toEqual([
      { label: "TPS (5 %) — n° 123456789RT0001", amount: 50 },
      { label: "TVQ (9,975 %) — n° 1234567890TQ0001", amount: 99.75 },
    ]);
  });

  it("n'affiche aucune taxe pour un petit fournisseur", () => {
    expect(invoiceTaxLines({ amount: 1000, tax: 0, gst: 0, qst: 0 })).toEqual([]);
  });

  it("garde une ligne unique pour les anciennes factures", () => {
    expect(invoiceTaxLines({ amount: 1000, tax: 149.75 })).toEqual([{ label: "Taxes (TPS + TVQ)", amount: 149.75 }]);
  });
});
