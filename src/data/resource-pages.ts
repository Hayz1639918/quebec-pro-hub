/**
 * Contenu des pages d'information (à propos, guides, FAQ…) en français et en
 * anglais. Aligné sur le modèle BâtirNet : demande vérifiée par SMS, 3
 * entrepreneurs maximum, gratuit pour le client, 3 % du contrat signé
 * (300 $ maximum) pour l'entrepreneur.
 */
export type ResourcePageKind =
  | "about"
  | "careers"
  | "blog"
  | "contact"
  | "help"
  | "client-guide"
  | "professional-guide"
  | "faq"
  | "cookies"
  | "compliance";

export type ResourceContent = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: Array<{ title: string; body: string }>;
  cta?: { label: string; href: string };
};

type Lang = "fr" | "en";

export const RESOURCE_PAGES: Record<ResourcePageKind, Record<Lang, ResourceContent>> = {
  about: {
    fr: {
      eyebrow: "À propos",
      title: "Un espace commun pour mieux organiser les projets de construction",
      intro: "BâtirNet met en relation les propriétaires et les entrepreneurs du Québec : une demande vérifiée, jusqu'à 3 entrepreneurs de la région, puis la soumission, le contrat et les factures au même endroit.",
      sections: [
        { title: "Notre rôle", body: "Envoyer chaque demande à un petit nombre d'entrepreneurs pertinents, pour que le client ne soit pas sollicité de partout et que l'entrepreneur ait une vraie chance d'obtenir le contrat." },
        { title: "Notre modèle", body: "Gratuit pour les clients. Inscription gratuite pour les entrepreneurs, qui paient 3 % du contrat signé (300 $ maximum), seulement lorsqu'ils obtiennent le contrat." },
        { title: "Ce que BâtirNet ne remplace pas", body: "La plateforme aide à organiser la relation entre les parties. Les décisions, vérifications et ententes finales demeurent sous la responsabilité des utilisateurs." },
      ],
      cta: { label: "Déposer une demande", href: "/demande" },
    },
    en: {
      eyebrow: "About",
      title: "One shared place to organize construction projects",
      intro: "BâtirNet connects Quebec homeowners and contractors: a verified request, up to 3 local contractors, then the quote, the contract and the invoices in one place.",
      sections: [
        { title: "Our role", body: "Send each request to a small number of relevant contractors, so the homeowner isn't flooded with calls and each contractor has a real chance of winning the job." },
        { title: "Our model", body: "Free for homeowners. Free sign-up for contractors, who pay 3% of the signed contract ($300 maximum), only when they win the job." },
        { title: "What BâtirNet does not replace", body: "The platform helps organize the relationship between the parties. Final decisions, checks and agreements remain the users' responsibility." },
      ],
      cta: { label: "Post a request", href: "/demande" },
    },
  },
  careers: {
    fr: {
      eyebrow: "Carrières",
      title: "Construire BâtirNet avec nous",
      intro: "Nous n'affichons aucune offre ouverte pour le moment. Cette page restera le point de référence pour les futures occasions.",
      sections: [
        { title: "Produit", body: "Nous cherchons à bâtir une expérience utile, rapide et claire pour les propriétaires comme pour les entrepreneurs." },
        { title: "Technologie", body: "Notre priorité est une plateforme fiable, sécuritaire, accessible et simple à faire évoluer." },
      ],
      cta: { label: "Nous contacter", href: "/contact" },
    },
    en: {
      eyebrow: "Careers",
      title: "Build BâtirNet with us",
      intro: "There are no open positions right now. This page will list future opportunities.",
      sections: [
        { title: "Product", body: "We want to build a useful, fast and clear experience for homeowners and contractors alike." },
        { title: "Technology", body: "Our priority is a reliable, secure and accessible platform that is easy to evolve." },
      ],
      cta: { label: "Contact us", href: "/contact" },
    },
  },
  blog: {
    fr: {
      eyebrow: "Blogue",
      title: "Conseils et nouveautés BâtirNet",
      intro: "Le blogue est en préparation. Les prochains contenus porteront sur la préparation d'un projet, la comparaison des soumissions et le suivi des travaux.",
      sections: [
        { title: "Préparer un projet", body: "Définir le besoin, le budget, l'échéancier et les informations à fournir avant de contacter des entrepreneurs." },
        { title: "Comparer plus clairement", body: "Comprendre les éléments importants d'une soumission et garder une trace structurée des échanges." },
      ],
      cta: { label: "Déposer une demande", href: "/demande" },
    },
    en: {
      eyebrow: "Blog",
      title: "Tips and news from BâtirNet",
      intro: "The blog is coming soon. Upcoming articles will cover preparing a project, comparing quotes and following up on the work.",
      sections: [
        { title: "Preparing a project", body: "Define the need, the budget, the timeline and the information to share before contacting contractors." },
        { title: "Comparing more clearly", body: "Understand the key parts of a quote and keep a structured record of your conversations." },
      ],
      cta: { label: "Post a request", href: "/demande" },
    },
  },
  contact: {
    fr: {
      eyebrow: "Contact",
      title: "Besoin d'aide avec BâtirNet ?",
      intro: "Consultez le centre d'aide pour les questions sur l'utilisation de la plateforme, ou écrivez-nous depuis votre compte.",
      sections: [
        { title: "Question sur votre compte", body: "Consultez d'abord le centre d'aide. Il couvre les parcours principaux pour les clients et les entrepreneurs." },
        { title: "Question sur un projet ou un contrat", body: "Gardez les informations du projet à portée de main afin de pouvoir identifier rapidement l'élément concerné." },
      ],
      cta: { label: "Ouvrir le centre d'aide", href: "/help" },
    },
    en: {
      eyebrow: "Contact",
      title: "Need help with BâtirNet?",
      intro: "Check the help center for questions about using the platform, or write to us from your account.",
      sections: [
        { title: "A question about your account", body: "Start with the help center. It covers the main journeys for homeowners and contractors." },
        { title: "A question about a project or contract", body: "Keep the project details handy so we can quickly find what your question is about." },
      ],
      cta: { label: "Open the help center", href: "/help" },
    },
  },
  help: {
    fr: {
      eyebrow: "Centre d'aide",
      title: "Les réponses essentielles pour avancer rapidement",
      intro: "Retrouvez les parcours principaux de BâtirNet sans devoir chercher dans plusieurs pages.",
      sections: [
        { title: "Je suis client", body: "Déposez une demande et confirmez votre numéro par SMS. Jusqu'à 3 entrepreneurs de votre région la reçoivent et vous envoient une soumission. Comparez, acceptez, puis signez le contrat en ligne." },
        { title: "Je suis entrepreneur", body: "Complétez votre profil (services, région, numéros de TPS et de TVQ). Les demandes de votre région arrivent dans « Demandes reçues ». Envoyez votre soumission ; vous payez 3 % seulement si le contrat est signé." },
        { title: "Contrats et factures", body: "Après la signature, les étapes de paiement sont créées. Chaque étape approuvée par le client produit une facture au nom de l'entrepreneur, avec la TPS et la TVQ séparées." },
      ],
      cta: { label: "Voir la FAQ", href: "/faq" },
    },
    en: {
      eyebrow: "Help center",
      title: "The essentials to get going quickly",
      intro: "Find BâtirNet's main journeys without searching through several pages.",
      sections: [
        { title: "I'm a homeowner", body: "Post a request and confirm your number by text message. Up to 3 local contractors receive it and send you a quote. Compare, accept, then sign the contract online." },
        { title: "I'm a contractor", body: "Complete your profile (services, region, GST and QST numbers). Requests from your area arrive in \"Received requests\". Send your quote; you pay 3% only if the contract is signed." },
        { title: "Contracts and invoices", body: "After signing, payment milestones are created. Each milestone the homeowner approves produces an invoice in the contractor's name, with GST and QST shown separately." },
      ],
      cta: { label: "See the FAQ", href: "/faq" },
    },
  },
  "client-guide": {
    fr: {
      eyebrow: "Guide client",
      title: "De l'idée au contrat signé",
      intro: "Un parcours simple : une demande, jusqu'à 3 soumissions, un contrat.",
      sections: [
        { title: "1. Décrivez votre projet", body: "Choisissez le type de travaux, décrivez le besoin, indiquez la ville et le budget, puis confirmez votre numéro par SMS. C'est gratuit." },
        { title: "2. Recevez jusqu'à 3 soumissions", body: "Votre demande est envoyée à 3 entrepreneurs de votre région au maximum. Ils voient vos coordonnées et vous envoient leur soumission." },
        { title: "3. Signez et suivez", body: "Acceptez la soumission qui vous convient, signez le contrat en ligne et retrouvez les étapes de paiement et les factures dans votre tableau de bord." },
      ],
      cta: { label: "Déposer une demande", href: "/demande" },
    },
    en: {
      eyebrow: "Homeowner guide",
      title: "From idea to signed contract",
      intro: "A simple journey: one request, up to 3 quotes, one contract.",
      sections: [
        { title: "1. Describe your project", body: "Choose the type of work, describe what you need, enter your city and budget, then confirm your number by text message. It's free." },
        { title: "2. Get up to 3 quotes", body: "Your request goes to at most 3 contractors in your area. They see your contact details and send you their quote." },
        { title: "3. Sign and follow up", body: "Accept the quote that suits you, sign the contract online, and find payment milestones and invoices in your dashboard." },
      ],
      cta: { label: "Post a request", href: "/demande" },
    },
  },
  "professional-guide": {
    fr: {
      eyebrow: "Guide entrepreneur",
      title: "Recevoir des demandes vérifiées, sans abonnement",
      intro: "Inscription gratuite. Vous payez 3 % du contrat signé (300 $ maximum), seulement lorsque vous obtenez le contrat.",
      sections: [
        { title: "1. Complétez votre profil", body: "Indiquez vos services, votre ville, votre région et vos numéros de TPS et de TVQ. Ce sont eux qui déterminent les demandes que vous recevez." },
        { title: "2. Répondez aux demandes", body: "Chaque demande est partagée avec 2 autres entrepreneurs au plus. Vous voyez les coordonnées du client et envoyez votre soumission depuis « Demandes reçues »." },
        { title: "3. Signez et facturez", body: "Créez le contrat, signez en ligne, puis demandez la validation de chaque étape de paiement. Les factures sont produites automatiquement avec la TPS et la TVQ." },
      ],
      cta: { label: "Créer mon profil gratuit", href: "/auth?mode=signup&type=professional" },
    },
    en: {
      eyebrow: "Contractor guide",
      title: "Receive verified requests, with no subscription",
      intro: "Free sign-up. You pay 3% of the signed contract ($300 maximum), only when you win the job.",
      sections: [
        { title: "1. Complete your profile", body: "Enter your services, city, region and GST/QST numbers. They determine which requests you receive." },
        { title: "2. Answer requests", body: "Each request is shared with at most 2 other contractors. You see the homeowner's contact details and send your quote from \"Received requests\"." },
        { title: "3. Sign and invoice", body: "Create the contract, sign online, then request approval for each payment milestone. Invoices are generated automatically with GST and QST." },
      ],
      cta: { label: "Create my free profile", href: "/auth?mode=signup&type=professional" },
    },
  },
  faq: {
    fr: {
      eyebrow: "FAQ",
      title: "Questions fréquentes",
      intro: "Les réponses aux questions les plus courantes sur le fonctionnement de BâtirNet.",
      sections: [
        { title: "Combien coûte BâtirNet ?", body: "Rien pour les clients. Les entrepreneurs s'inscrivent gratuitement et paient 3 % du contrat signé, avec un maximum de 300 $ par contrat." },
        { title: "À combien d'entrepreneurs ma demande est-elle envoyée ?", body: "À 3 entrepreneurs de votre région au maximum, choisis selon le type de travaux et la proximité. Si l'un d'eux refuse, un autre peut la recevoir." },
        { title: "Pourquoi confirmer mon numéro par SMS ?", body: "Pour que les entrepreneurs reçoivent de vraies demandes et puissent vous joindre. Votre nom et vos coordonnées ne sont visibles que par les entrepreneurs qui reçoivent votre demande." },
        { title: "Les paiements passent-ils par BâtirNet ?", body: "Non. Vous payez l'entrepreneur directement. BâtirNet consigne le contrat, les étapes de paiement et les factures." },
        { title: "Est-ce que BâtirNet effectue les travaux ?", body: "Non. BâtirNet met en relation et aide à organiser le projet. Les travaux sont réalisés par l'entrepreneur choisi." },
      ],
      cta: { label: "Voir le centre d'aide", href: "/help" },
    },
    en: {
      eyebrow: "FAQ",
      title: "Frequently asked questions",
      intro: "Answers to the most common questions about how BâtirNet works.",
      sections: [
        { title: "How much does BâtirNet cost?", body: "Nothing for homeowners. Contractors sign up for free and pay 3% of the signed contract, up to $300 per contract." },
        { title: "How many contractors receive my request?", body: "At most 3 contractors in your area, chosen by type of work and proximity. If one declines, another may receive it." },
        { title: "Why confirm my number by text message?", body: "So contractors get real requests and can reach you. Your name and contact details are visible only to the contractors who receive your request." },
        { title: "Do payments go through BâtirNet?", body: "No. You pay the contractor directly. BâtirNet records the contract, payment milestones and invoices." },
        { title: "Does BâtirNet do the work?", body: "No. BâtirNet connects you and helps organize the project. The work is done by the contractor you choose." },
      ],
      cta: { label: "See the help center", href: "/help" },
    },
  },
  cookies: {
    fr: {
      eyebrow: "Cookies",
      title: "Utilisation des cookies et du stockage local",
      intro: "Cette page explique pourquoi certaines données techniques peuvent être conservées dans votre navigateur pour faire fonctionner BâtirNet.",
      sections: [
        { title: "Fonctionnement essentiel", body: "Certains éléments techniques sont nécessaires pour maintenir une session, conserver des préférences ou assurer la stabilité de la navigation." },
        { title: "Préférences", body: "Des informations locales peuvent être utilisées pour retenir des choix d'interface, comme la langue." },
        { title: "Protection de vos données", body: "Pour les informations détaillées sur les données personnelles et vos droits, consultez la politique de confidentialité." },
      ],
      cta: { label: "Politique de confidentialité", href: "/privacy-policy" },
    },
    en: {
      eyebrow: "Cookies",
      title: "Use of cookies and local storage",
      intro: "This page explains why some technical data may be kept in your browser to make BâtirNet work.",
      sections: [
        { title: "Essential operation", body: "Some technical items are needed to keep you signed in, remember preferences or keep browsing stable." },
        { title: "Preferences", body: "Local information may be used to remember interface choices, such as language." },
        { title: "Protecting your data", body: "For details on personal information and your rights, see the privacy policy." },
      ],
      cta: { label: "Privacy policy", href: "/privacy-policy" },
    },
  },
  compliance: {
    fr: {
      eyebrow: "Conformité",
      title: "Une utilisation responsable de la plateforme",
      intro: "BâtirNet fournit des outils numériques de mise en relation et de suivi. Les utilisateurs demeurent responsables de leurs vérifications, obligations et ententes.",
      sections: [
        { title: "Informations de profil", body: "Les informations d'un profil facilitent l'évaluation initiale d'un entrepreneur. Elles ne remplacent pas les vérifications que les parties jugent nécessaires, comme la licence RBQ." },
        { title: "Contrats", body: "Les outils contractuels servent à structurer et conserver les informations entre les parties. Chaque utilisateur doit s'assurer que l'entente répond à sa situation." },
        { title: "Confidentialité", body: "Les règles concernant la collecte et le traitement des données sont présentées dans la politique de confidentialité." },
      ],
      cta: { label: "Consulter les conditions", href: "/terms-of-service" },
    },
    en: {
      eyebrow: "Compliance",
      title: "Responsible use of the platform",
      intro: "BâtirNet provides digital tools to connect and follow up. Users remain responsible for their own checks, obligations and agreements.",
      sections: [
        { title: "Profile information", body: "Profile information helps with an initial assessment of a contractor. It does not replace the checks the parties consider necessary, such as the RBQ licence." },
        { title: "Contracts", body: "Contract tools help structure and keep information between the parties. Each user must make sure the agreement fits their situation." },
        { title: "Privacy", body: "The rules on collecting and processing data are set out in the privacy policy." },
      ],
      cta: { label: "Read the terms", href: "/terms-of-service" },
    },
  },
};
