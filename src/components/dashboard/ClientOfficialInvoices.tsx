import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Download, Loader2 } from "lucide-react";
import type { InvoiceData } from "@/components/InvoicePDF";
import { downloadInvoicePdf } from "@/lib/invoice-download";
import { invoiceTaxLines } from "@/lib/quebec-tax";

type ClientInvoice = InvoiceData & { id: string; status: string };

/**
 * Factures officielles émises par l'entrepreneur quand le client approuve une
 * étape de paiement : nom de l'entrepreneur, TPS et TVQ séparées, PDF.
 */
export default function ClientOfficialInvoices({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("en") ? "en-CA" : "fr-CA";
  const money = (value: number) => Number(value).toLocaleString(locale, { style: "currency", currency: "CAD" });
  const [invoices, setInvoices] = useState<ClientInvoice[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("invoices")
      .select("id, invoice_number, client_name, client_address, project_title, milestone, amount, tax, gst, qst, gst_number, qst_number, contractor_name, total, payment_method, issued_at, due_at, paid_at, status")
      .eq("client_id", userId)
      .order("issued_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setFailed(true);
        setInvoices((data as ClientInvoice[]) ?? []);
      });
  }, [userId]);

  const download = async (invoice: ClientInvoice) => {
    setDownloading(invoice.id);
    try {
      await downloadInvoicePdf(invoice);
    } catch (e) {
      console.error("PDF generation failed", e);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          {t("dashboard.invoices_tab.official_title")}
        </CardTitle>
        <CardDescription>{t("dashboard.invoices_tab.official_description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {invoices === null ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label={t("dashboard.invoices_tab.loading")} />
        ) : failed ? (
          <p className="text-sm text-destructive">{t("dashboard.invoices_tab.official_error")}</p>
        ) : invoices.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("dashboard.invoices_tab.official_empty")}</p>
        ) : (
          <ul className="space-y-3">
            {invoices.map((invoice) => (
              <li key={invoice.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border rounded-lg">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{invoice.invoice_number} · {invoice.milestone}</p>
                  <p className="text-muted-foreground">
                    {invoice.contractor_name || t("dashboard.invoices_tab.contractor_fallback")} · {invoice.project_title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {invoiceTaxLines(invoice).map((line) => `${line.label} : ${money(line.amount)}`).join(" · ") ||
                      t("dashboard.invoices_tab.no_tax")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-semibold">{money(invoice.total)}</p>
                    <Badge variant={invoice.status === "paid" ? "default" : "secondary"} className="text-xs">
                      {invoice.status === "paid" ? t("dashboard.invoices_tab.invoice_paid") : t("dashboard.invoices_tab.invoice_pending")}
                    </Badge>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => download(invoice)} disabled={downloading === invoice.id}>
                    {downloading === invoice.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    <span className="ml-1">PDF</span>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
