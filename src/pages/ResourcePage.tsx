import { ArrowRight, BookOpen, Building2, CircleHelp, Cookie, FileCheck2, Mail, ShieldCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useTranslation } from "react-i18next";
import { RESOURCE_PAGES, type ResourcePageKind } from "@/data/resource-pages";

export type { ResourcePageKind } from "@/data/resource-pages";

interface ResourcePageProps {
  kind: ResourcePageKind;
}

const ICONS: Record<ResourcePageKind, typeof Building2> = {
  about: Building2,
  careers: Users,
  blog: BookOpen,
  contact: Mail,
  help: CircleHelp,
  "client-guide": FileCheck2,
  "professional-guide": Building2,
  faq: CircleHelp,
  cookies: Cookie,
  compliance: ShieldCheck,
};

const ResourcePage = ({ kind }: ResourcePageProps) => {
  const { t, i18n } = useTranslation();
  const page = RESOURCE_PAGES[kind][i18n.language.startsWith("en") ? "en" : "fr"];
  const Icon = ICONS[kind];

  return (
    <div className="min-h-screen bg-[#f7f9fc] flex flex-col">
      <Navigation />
      <main className="flex-1 pt-24 sm:pt-28">
        <section className="bn-page-hero">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="max-w-4xl bn-reveal">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-white px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-primary/70 shadow-sm">
                <Icon className="h-4 w-4" />
                {page.eyebrow}
              </div>
              <h1 className="mt-5 max-w-3xl font-ui text-3xl sm:text-5xl font-bold leading-tight tracking-tight text-primary">{page.title}</h1>
              <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-600">{page.intro}</p>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {page.sections.map((section, index) => (
              <article key={section.title} className="bn-surface bn-card-lift bn-reveal" style={{ animationDelay: `${index * 70}ms` }}>
                <div className="h-1 w-10 rounded-full bg-primary/70 mb-5" />
                <h2 className="font-ui text-lg font-bold text-primary">{section.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{section.body}</p>
              </article>
            ))}
          </div>

          {page.cta && (
            <div className="mt-10 rounded-[1.5rem] bg-primary px-6 sm:px-8 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 shadow-[0_20px_50px_-30px_rgba(13,43,69,0.7)]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/60">{t("resource_page.next_step")}</p>
                <p className="mt-1 text-lg font-semibold text-white">{t("resource_page.continue")}</p>
              </div>
              <Link to={page.cta.href} className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-primary hover:-translate-y-0.5 transition-transform">
                {page.cta.label}<ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default ResourcePage;
