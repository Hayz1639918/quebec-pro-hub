import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import translationFR from './locales/fr.json';
import translationEN from './locales/en.json';

// Les ressources de traduction
const resources = {
  fr: {
    translation: translationFR
  },
  en: {
    translation: translationEN
  }
};

i18n
  // Détection automatique de la langue du navigateur
  .use(LanguageDetector)
  // Passe l'instance i18n à react-i18next
  .use(initReactI18next)
  // Initialise i18next
  .init({
    resources,
    fallbackLng: 'fr', // Langue par défaut si détection échoue
    // Pas de `lng` forcé : il écrasait le choix enregistré de l'utilisateur
    // (un visiteur qui choisissait l'anglais revenait en français au rechargement).
    supportedLngs: ['fr', 'en'],
    load: 'languageOnly', // en-CA → en, fr-CA → fr
    debug: false, // Mode debug (mettre à true pour voir les logs)
    
    // Options de détection
    detection: {
      // Français par défaut (Québec, Charte de la langue française) ; l'anglais
      // seulement si l'utilisateur l'a choisi : localStorage -> cookie -> défaut.
      order: ['localStorage', 'cookie'],
      // Clés de stockage
      lookupLocalStorage: 'i18nextLng',
      lookupCookie: 'i18next',
      // Cache la sélection de langue
      caches: ['localStorage', 'cookie'],
    },

    interpolation: {
      escapeValue: false // React échappe déjà les valeurs
    },

    // Fallback pour les clés manquantes
    keySeparator: '.',
    
    react: {
      useSuspense: false // Désactive le suspense pour éviter les problèmes
    }
  });

export default i18n;


// Garde l'attribut lang du document synchronisé (lecteurs d'écran, traduction du navigateur).
const syncDocumentLang = (lng: string) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lng.startsWith('en') ? 'en' : 'fr';
};
syncDocumentLang(i18n.language || 'fr');
i18n.on('languageChanged', syncDocumentLang);
