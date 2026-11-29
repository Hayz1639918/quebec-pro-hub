/**
 * Lignes de taxes d'une facture au Québec : TPS (5 %) et TVQ (9,975 %) sur des
 * lignes séparées, avec les numéros d'inscription de l'entrepreneur. Un
 * entrepreneur non inscrit (petit fournisseur) ne facture aucune taxe.
 */
export type TaxableInvoice = {
  amount: number;
  tax: number;
  gst?: number | null;
  qst?: number | null;
  gst_number?: string | null;
  qst_number?: string | null;
};

export type TaxLine = { label: string; amount: number };

export const GST_RATE = 0.05;
export const QST_RATE = 0.09975;

export const invoiceTaxLines = (invoice: TaxableInvoice, { withNumbers = true } = {}): TaxLine[] => {
  const gst = Number(invoice.gst ?? 0);
  const qst = Number(invoice.qst ?? 0);
  const lines: TaxLine[] = [];
  if (gst > 0) {
    lines.push({ label: `TPS (5 %)${withNumbers && invoice.gst_number ? ` — n° ${invoice.gst_number}` : ""}`, amount: gst });
  }
  if (qst > 0) {
    lines.push({ label: `TVQ (9,975 %)${withNumbers && invoice.qst_number ? ` — n° ${invoice.qst_number}` : ""}`, amount: qst });
  }
  // Factures émises avant la séparation des taxes : un seul montant connu.
  if (lines.length === 0 && Number(invoice.tax) > 0) {
    lines.push({ label: "Taxes (TPS + TVQ)", amount: Number(invoice.tax) });
  }
  return lines;
};

export const NO_TAX_NOTICE =
  "Taxes non applicables : l'entrepreneur n'est pas inscrit aux fichiers de la TPS et de la TVQ.";

/** Numéros d'inscription à afficher sous le nom de l'entrepreneur. */
export const taxRegistrationLine = (invoice: TaxableInvoice): string =>
  [invoice.gst_number && `TPS : ${invoice.gst_number}`, invoice.qst_number && `TVQ : ${invoice.qst_number}`]
    .filter(Boolean)
    .join(" · ");
