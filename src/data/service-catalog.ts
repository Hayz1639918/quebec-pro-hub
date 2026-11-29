/**
 * Catalogue partagé des métiers et des régions.
 *
 * La valeur enregistrée en base est toujours la valeur française (`value`) :
 * la mise en relation automatique compare la catégorie d'une demande aux
 * services des entrepreneurs, donc les deux doivent utiliser la même valeur,
 * quelle que soit la langue de l'interface.
 */
export type CatalogItem = { value: string; fr: string; en: string };

export const SERVICE_CATEGORIES: CatalogItem[] = [
  { value: "Rénovation résidentielle", fr: "Rénovation résidentielle", en: "Residential renovation" },
  { value: "Construction neuve", fr: "Construction neuve", en: "New construction" },
  { value: "Toiture", fr: "Toiture", en: "Roofing" },
  { value: "Plomberie", fr: "Plomberie", en: "Plumbing" },
  { value: "Électricité", fr: "Électricité", en: "Electrical" },
  { value: "Menuiserie", fr: "Menuiserie", en: "Carpentry" },
  { value: "Maçonnerie", fr: "Maçonnerie", en: "Masonry" },
  { value: "Peinture", fr: "Peinture", en: "Painting" },
  { value: "Isolation", fr: "Isolation", en: "Insulation" },
  { value: "Aménagement paysager", fr: "Aménagement paysager", en: "Landscaping" },
  { value: "Cuisine et salle de bain", fr: "Cuisine et salle de bain", en: "Kitchen and bathroom" },
  { value: "Extension et agrandissement", fr: "Extension et agrandissement", en: "Addition and extension" },
];

/** Les 17 régions administratives du Québec. */
export const QUEBEC_REGIONS: CatalogItem[] = [
  { value: "Bas-Saint-Laurent", fr: "Bas-Saint-Laurent", en: "Bas-Saint-Laurent" },
  { value: "Saguenay–Lac-Saint-Jean", fr: "Saguenay–Lac-Saint-Jean", en: "Saguenay–Lac-Saint-Jean" },
  { value: "Capitale-Nationale", fr: "Capitale-Nationale (Québec)", en: "Capitale-Nationale (Quebec City)" },
  { value: "Mauricie", fr: "Mauricie", en: "Mauricie" },
  { value: "Estrie", fr: "Estrie", en: "Eastern Townships (Estrie)" },
  { value: "Montréal", fr: "Montréal", en: "Montreal" },
  { value: "Outaouais", fr: "Outaouais", en: "Outaouais" },
  { value: "Abitibi-Témiscamingue", fr: "Abitibi-Témiscamingue", en: "Abitibi-Témiscamingue" },
  { value: "Côte-Nord", fr: "Côte-Nord", en: "Côte-Nord" },
  { value: "Nord-du-Québec", fr: "Nord-du-Québec", en: "Nord-du-Québec" },
  { value: "Gaspésie–Îles-de-la-Madeleine", fr: "Gaspésie–Îles-de-la-Madeleine", en: "Gaspésie–Îles-de-la-Madeleine" },
  { value: "Chaudière-Appalaches", fr: "Chaudière-Appalaches", en: "Chaudière-Appalaches" },
  { value: "Laval", fr: "Laval", en: "Laval" },
  { value: "Lanaudière", fr: "Lanaudière", en: "Lanaudière" },
  { value: "Laurentides", fr: "Laurentides", en: "Laurentides" },
  { value: "Montérégie", fr: "Montérégie", en: "Montérégie" },
  { value: "Centre-du-Québec", fr: "Centre-du-Québec", en: "Centre-du-Québec" },
];

export const catalogLabel = (items: CatalogItem[], value: string | null | undefined, language: string) => {
  if (!value) return "";
  const item = items.find((entry) => entry.value === value);
  if (!item) return value;
  return language.startsWith("en") ? item.en : item.fr;
};

/** Normalise un numéro canadien saisi librement vers le format E.164 (+1XXXXXXXXXX). */
export const toE164CanadianPhone = (input: string): string | null => {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
};

/** Affiche un numéro nord-américain sous la forme 514 555-0123. */
export const formatPhoneForDisplay = (input: string | null | undefined): string => {
  if (!input) return "";
  const digits = input.replace(/\D/g, "");
  const local = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (local.length !== 10) return input;
  return `${local.slice(0, 3)} ${local.slice(3, 6)}-${local.slice(6)}`;
};
