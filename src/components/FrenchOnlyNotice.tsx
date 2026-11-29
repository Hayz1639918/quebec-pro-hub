import { Info } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Avis affiché en anglais seulement : le document légal est rédigé en français. */
const FrenchOnlyNotice = () => {
  const { i18n } = useTranslation();
  if (!i18n.language.startsWith("en")) return null;
  return (
    <p className="mb-8 flex gap-2 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm" lang="en">
      <Info className="h-4 w-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
      This document is currently available in French only, and the French version governs. An English version is in preparation.
      Questions: privacy@batirnet.com.
    </p>
  );
};

export default FrenchOnlyNotice;
