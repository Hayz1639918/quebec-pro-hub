import { useCallback } from "react";
import { useTranslation } from "react-i18next";

/**
 * Texte propre à une page, écrit en français et en anglais côte à côte :
 * `tr("Disponible", "Available")`. Les textes partagés entre plusieurs écrans
 * restent dans les fichiers de traduction (fr.json / en.json).
 */
export const pickLanguage = (language: string | undefined, fr: string, en: string) =>
  language?.startsWith("en") ? en : fr;

export const useBilingual = () => {
  const { i18n } = useTranslation();
  const language = i18n.language;
  return useCallback((fr: string, en: string) => pickLanguage(language, fr, en), [language]);
};
