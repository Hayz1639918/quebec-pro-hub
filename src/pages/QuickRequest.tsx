import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Loader2, Phone, ShieldCheck, Upload, Users, X } from "lucide-react";
import {
  QUEBEC_REGIONS,
  SERVICE_CATEGORIES,
  catalogLabel,
  toE164CanadianPhone,
} from "@/data/service-catalog";

type Step = "details" | "code" | "done";

const BUDGETS = [
  { value: "0-5000", min: null, max: 5000 },
  { value: "5000-15000", min: 5000, max: 15000 },
  { value: "15000-50000", min: 15000, max: 50000 },
  { value: "50000+", min: 50000, max: null },
  { value: "unknown", min: null, max: null },
] as const;

const MAX_FILES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/**
 * Dépôt d'une demande en une page : le propriétaire décrit ses travaux et
 * confirme son numéro par texto. Aucun compte avec mot de passe n'est requis.
 * La demande est ensuite envoyée automatiquement à 3 entrepreneurs au maximum.
 */
const QuickRequest = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [session, setSession] = useState<Session | null>(null);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [userType, setUserType] = useState<string | null>(null);

  const [step, setStep] = useState<Step>("details");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState("");
  const [budget, setBudget] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [matchedCount, setMatchedCount] = useState(0);

  useEffect(() => {
    const load = async (current: Session | null) => {
      setSession(current);
      if (!current) {
        setPhoneVerified(false);
        setUserType(null);
        return;
      }
      setPhoneVerified(Boolean(current.user.phone && current.user.phone_confirmed_at));
      const { data } = await supabase
        .from("profiles")
        .select("user_type, full_name, phone")
        .eq("id", current.user.id)
        .maybeSingle();
      setUserType(data?.user_type ?? null);
      if (data?.full_name && data.full_name !== "Utilisateur") setFullName((value) => value || data.full_name);
      if (data?.phone) setPhone((value) => value || data.phone);
    };
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      void load(next);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const isProfessional = userType === "professional";

  const validate = () => {
    const next: Record<string, string> = {};
    if (!category) next.category = t("quick_request.errors.category");
    if (description.trim().length < 20) next.description = t("quick_request.errors.description");
    if (!city.trim()) next.city = t("quick_request.errors.city");
    if (!region) next.region = t("quick_request.errors.region");
    if (!fullName.trim()) next.fullName = t("quick_request.errors.name");
    if (!phoneVerified && !toE164CanadianPhone(phone)) next.phone = t("quick_request.errors.phone");
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) window.requestAnimationFrame(() => document.getElementById(`qr-${first}`)?.focus());
    return !first;
  };

  const handleFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files || []);
    const valid = picked.filter((file) => {
      if (!ACCEPTED_TYPES.includes(file.type) || file.size > MAX_FILE_SIZE) {
        toast({ variant: "destructive", title: t("quick_request.errors.file", { name: file.name }) });
        return false;
      }
      return true;
    });
    setFiles((current) => [...current, ...valid].slice(0, MAX_FILES));
    event.target.value = "";
  };

  const sendCode = async () => {
    const e164 = toE164CanadianPhone(phone);
    if (!e164) return;
    setBusy(true);
    try {
      const { error } = session
        ? await supabase.auth.updateUser({ phone: e164 })
        : await supabase.auth.signInWithOtp({
            phone: e164,
            options: { data: { full_name: fullName.trim(), user_type: "client" } },
          });
      if (error) throw error;
      setStep("code");
      toast({ title: t("quick_request.code_sent", { phone: e164 }) });
    } catch (error) {
      console.error("SMS code error:", error);
      toast({
        variant: "destructive",
        title: t("quick_request.errors.sms_title"),
        description: t("quick_request.errors.sms_description"),
      });
    } finally {
      setBusy(false);
    }
  };

  const createProject = async (activeSession: Session) => {
    const userId = activeSession.user.id;
    await supabase.from("profiles").update({ full_name: fullName.trim() }).eq("id", userId);

    const range = BUDGETS.find((item) => item.value === budget);
    const categoryLabel = catalogLabel(SERVICE_CATEGORIES, category, "fr");
    const projectId = crypto.randomUUID();

    const { error } = await supabase.from("projects").insert({
      id: projectId,
      client_id: userId,
      title: `${categoryLabel} — ${city.trim()}`.slice(0, 200),
      description: description.trim(),
      category,
      budget_min: range?.min ?? null,
      budget_max: range?.max ?? null,
      city: city.trim(),
      region,
      status: "open",
    });
    if (error) throw error;

    const attachments: string[] = [];
    for (const file of files) {
      const extension = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1];
      const path = `${projectId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("projects").upload(path, file);
      if (uploadError) {
        console.error("Upload error:", uploadError);
        continue;
      }
      attachments.push(supabase.storage.from("projects").getPublicUrl(path).data.publicUrl);
    }
    await Promise.all(
      attachments.map((imageUrl, displayOrder) =>
        supabase.from("project_images").insert({ project_id: projectId, image_url: imageUrl, display_order: displayOrder }),
      ),
    );

    const { count } = await supabase
      .from("project_invitations")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId);

    setCreatedProjectId(projectId);
    setMatchedCount(count ?? 0);
    setStep("done");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isProfessional || !validate()) return;

    if (session && phoneVerified) {
      setBusy(true);
      try {
        await createProject(session);
      } catch (error) {
        console.error("Project creation error:", error);
        toast({ variant: "destructive", title: t("quick_request.errors.create") });
      } finally {
        setBusy(false);
      }
      return;
    }
    await sendCode();
  };

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    const e164 = toE164CanadianPhone(phone);
    if (!e164 || code.trim().length < 4) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: e164,
        token: code.trim(),
        type: session ? "phone_change" : "sms",
      });
      if (error || !data.session) throw error ?? new Error("No session");
      setPhoneVerified(true);
      await createProject(data.session);
    } catch (error) {
      console.error("OTP verification error:", error);
      toast({ variant: "destructive", title: t("quick_request.errors.code") });
    } finally {
      setBusy(false);
    }
  };

  const fieldError = (key: string) =>
    errors[key] ? (
      <p id={`qr-${key}-error`} className="text-sm text-destructive">
        {errors[key]}
      </p>
    ) : null;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navigation />
      <main className="flex-1 container max-w-2xl mx-auto px-4 py-8 sm:py-12">
        <div className="mb-6 space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold">{t("quick_request.title")}</h1>
          <p className="text-muted-foreground">{t("quick_request.subtitle")}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" />{t("quick_request.promise_three")}</li>
            <li className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" />{t("quick_request.promise_private")}</li>
            <li className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-primary" />{t("quick_request.promise_free")}</li>
          </ul>
        </div>

        {isProfessional && (
          <Card className="mb-6 border-destructive/40">
            <CardContent className="pt-6 text-sm">{t("quick_request.pro_account")}</CardContent>
          </Card>
        )}

        {step === "details" && (
          <Card>
            <CardContent className="pt-6">
              <form className="space-y-5" onSubmit={handleSubmit} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="qr-category">{t("quick_request.fields.category")} *</Label>
                  <Select value={category} onValueChange={(value) => { setCategory(value); setErrors((e) => ({ ...e, category: "" })); }}>
                    <SelectTrigger id="qr-category" aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? "qr-category-error" : undefined}>
                      <SelectValue placeholder={t("quick_request.fields.category_placeholder")} />
                    </SelectTrigger>
                    <SelectContent>
                      {SERVICE_CATEGORIES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>{catalogLabel(SERVICE_CATEGORIES, item.value, i18n.language)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldError("category")}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="qr-description">{t("quick_request.fields.description")} *</Label>
                  <Textarea
                    id="qr-description"
                    rows={5}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder={t("quick_request.fields.description_placeholder")}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={errors.description ? "qr-description-error" : undefined}
                    maxLength={3000}
                  />
                  {fieldError("description")}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="qr-city">{t("quick_request.fields.city")} *</Label>
                    <Input id="qr-city" value={city} onChange={(event) => setCity(event.target.value)} autoComplete="address-level2" aria-invalid={Boolean(errors.city)} aria-describedby={errors.city ? "qr-city-error" : undefined} />
                    {fieldError("city")}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="qr-region">{t("quick_request.fields.region")} *</Label>
                    <Select value={region} onValueChange={(value) => { setRegion(value); setErrors((e) => ({ ...e, region: "" })); }}>
                      <SelectTrigger id="qr-region" aria-invalid={Boolean(errors.region)} aria-describedby={errors.region ? "qr-region-error" : undefined}>
                        <SelectValue placeholder={t("quick_request.fields.region_placeholder")} />
                      </SelectTrigger>
                      <SelectContent>
                        {QUEBEC_REGIONS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>{catalogLabel(QUEBEC_REGIONS, item.value, i18n.language)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldError("region")}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="qr-budget">{t("quick_request.fields.budget")}</Label>
                  <Select value={budget} onValueChange={setBudget}>
                    <SelectTrigger id="qr-budget"><SelectValue placeholder={t("quick_request.fields.budget_placeholder")} /></SelectTrigger>
                    <SelectContent>
                      {BUDGETS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>{t(`quick_request.budgets.${item.value}`)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="qr-files">{t("quick_request.fields.photos")}</Label>
                  <label htmlFor="qr-files" className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-4 text-sm text-muted-foreground hover:bg-muted/50">
                    <Upload className="h-4 w-4" />
                    {t("quick_request.fields.photos_hint", { max: MAX_FILES })}
                  </label>
                  <input id="qr-files" type="file" className="sr-only" accept={ACCEPTED_TYPES.join(",")} multiple onChange={handleFiles} />
                  {files.length > 0 && (
                    <ul className="space-y-1 text-sm">
                      {files.map((file, index) => (
                        <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 rounded bg-muted px-3 py-1.5">
                          <span className="truncate">{file.name}</span>
                          <button type="button" className="shrink-0 rounded p-1 hover:bg-background" onClick={() => setFiles((current) => current.filter((_, i) => i !== index))} aria-label={t("quick_request.remove_file", { name: file.name })}>
                            <X className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="qr-fullName">{t("quick_request.fields.name")} *</Label>
                    <Input id="qr-fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? "qr-fullName-error" : undefined} />
                    {fieldError("fullName")}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="qr-phone">{t("quick_request.fields.phone")} *</Label>
                    <Input id="qr-phone" type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="514 555-0123" autoComplete="tel" disabled={phoneVerified} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "qr-phone-error" : "qr-phone-help"} />
                    {fieldError("phone") ?? (
                      <p id="qr-phone-help" className="text-xs text-muted-foreground">
                        {phoneVerified ? t("quick_request.phone_verified") : t("quick_request.phone_help")}
                      </p>
                    )}
                  </div>
                </div>

                <Button type="submit" className="w-full" size="lg" disabled={busy || isProfessional}>
                  {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Phone className="mr-2 h-4 w-4" />}
                  {phoneVerified ? t("quick_request.submit_verified") : t("quick_request.submit")}
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  {t("quick_request.legal_prefix")}{" "}
                  <Link to="/terms-of-service" className="underline">{t("quick_request.terms")}</Link>{" "}
                  {t("quick_request.and")}{" "}
                  <Link to="/privacy-policy" className="underline">{t("quick_request.privacy")}</Link>.
                </p>
              </form>
            </CardContent>
          </Card>
        )}

        {step === "code" && (
          <Card>
            <CardHeader>
              <CardTitle>{t("quick_request.code_title")}</CardTitle>
              <CardDescription>{t("quick_request.code_description", { phone: toE164CanadianPhone(phone) })}</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleVerify}>
                <div className="space-y-2">
                  <Label htmlFor="qr-code">{t("quick_request.code_label")}</Label>
                  <Input id="qr-code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} autoFocus />
                </div>
                <Button type="submit" className="w-full" disabled={busy || code.length < 4}>
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {t("quick_request.code_submit")}
                </Button>
                <div className="flex justify-between text-sm">
                  <button type="button" className="underline" onClick={() => setStep("details")}>{t("quick_request.code_back")}</button>
                  <button type="button" className="underline" disabled={busy} onClick={() => void sendCode()}>{t("quick_request.code_resend")}</button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {step === "done" && (
          <Card>
            <CardContent className="pt-6 space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
              <h2 className="text-xl font-semibold">{t("quick_request.done_title")}</h2>
              <p className="text-muted-foreground">
                {matchedCount > 0
                  ? t("quick_request.done_matched", { count: matchedCount })
                  : t("quick_request.done_unmatched")}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                {createdProjectId && (
                  <Button onClick={() => navigate(`/project/${createdProjectId}`)}>{t("quick_request.done_follow")}</Button>
                )}
                <Button variant="outline" onClick={() => navigate("/dashboard")}>{t("quick_request.done_dashboard")}</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default QuickRequest;
