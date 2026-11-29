import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle2, Loader2, Receipt } from "lucide-react";

type Commission = {
  id: string;
  contract_id: string;
  contract_amount: number;
  amount: number;
  status: string;
  signed_at: string;
};

/**
 * Facturation BâtirNet de l'entrepreneur : inscription gratuite, 3 % du
 * contrat signé (300 $ maximum). Remplace l'ancienne page d'abonnement Premium.
 */
const ProSubscription = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [commissions, setCommissions] = useState<Commission[]>([]);

  const locale = i18n.language.startsWith("en") ? "en-CA" : "fr-CA";
  const money = (value: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "CAD" }).format(Number(value));

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth?mode=login");
        return;
      }
      const { data: prof } = await supabase
        .from("profiles")
        .select("user_type")
        .eq("id", session.user.id)
        .single();
      if (prof?.user_type !== "professional") {
        navigate("/");
        return;
      }
      const { data } = await supabase
        .from("platform_commissions")
        .select("id, contract_id, contract_amount, amount, status, signed_at")
        .eq("professional_id", session.user.id)
        .order("signed_at", { ascending: false });
      setCommissions(data ?? []);
      setLoading(false);
    })();
  }, [navigate]);

  const due = commissions.filter((item) => item.status === "due" || item.status === "invoiced");
  const totalDue = due.reduce((sum, item) => sum + Number(item.amount), 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label={t("pro_billing.loading")} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navigation />
      <main className="flex-1 container max-w-3xl mx-auto px-4 pt-24 pb-12 space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate("/pro/dashboard")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("pro_billing.back")}
        </Button>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{t("pro_billing.title")}</h1>
          <p className="text-muted-foreground mt-1">{t("pro_billing.subtitle")}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t("pro_billing.model_title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {["free_signup", "three_max", "commission", "cap", "no_win_no_fee"].map((key) => (
                <li key={key} className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                  <span>{t(`pro_billing.model.${key}`)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" />
              {t("pro_billing.commissions_title")}
            </CardTitle>
            <CardDescription>
              {t("pro_billing.total_due", { amount: money(totalDue) })}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {commissions.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("pro_billing.empty")}</p>
            ) : (
              <ul className="divide-y">
                {commissions.map((item) => (
                  <li key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3">
                    <div className="text-sm">
                      <p className="font-medium">
                        {t("pro_billing.line", {
                          contract: money(item.contract_amount),
                          date: new Date(item.signed_at).toLocaleDateString(locale),
                        })}
                      </p>
                      <button
                        type="button"
                        className="text-primary underline text-xs"
                        onClick={() => navigate(`/contracts?contract=${item.contract_id}`)}
                      >
                        {t("pro_billing.view_contract")}
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{money(item.amount)}</span>
                      <Badge variant={item.status === "paid" ? "default" : "secondary"}>
                        {t(`pro_billing.status.${item.status}`)}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default ProSubscription;
