import { pdf } from "@react-pdf/renderer";
import { InvoicePDF, type InvoiceData } from "@/components/InvoicePDF";

/** Génère le PDF d'une facture et le télécharge (partagé entre l'entrepreneur et le client). */
export const downloadInvoicePdf = async (invoice: InvoiceData, contractorName?: string | null) => {
  const blob = await pdf(
    <InvoicePDF invoice={invoice} contractorName={contractorName || invoice.contractor_name || undefined} />,
  ).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${invoice.invoice_number}.pdf`;
  link.click();
  URL.revokeObjectURL(url);
};
