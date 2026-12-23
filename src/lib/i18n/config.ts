/**
 * Served locales. English is the default and has no URL prefix.
 * A locale is added here only after its dictionary and translation-review
 * receipt both exist.
 */
export const LOCALES = ["en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const NON_DEFAULT_LOCALES = LOCALES.filter(
  (locale): locale is Exclude<Locale, "en"> => locale !== DEFAULT_LOCALE,
);

/** Contract base paths — order is the public route order (English first). */
export const BASE_PATHS = [
  "/",
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
  "/about",
  "/privacy",
  "/contact",
] as const;
export type BasePath = (typeof BASE_PATHS)[number];

/** Footer guide links, in the order the footer renders them. */
export const PRIMARY_ORDER = [
  "/codes",
  "/how-to-play",
  "/game-passes",
  "/pc-parts",
  "/ai-training",
  "/data-center",
  "/updates",
] as const;

/** Footer-only routes. */
export const FOOTER_ORDER = ["/about", "/privacy", "/contact"] as const;

/** Per-locale document / discovery config. */
export const LOCALE_CONFIG: Record<
  Locale,
  {
    code: Locale;
    htmlLang: string;
    hreflang: string;
    pathPrefix: string;
    languageName: string;
    ogLocale: string;
  }
> = {
  en: {
    code: "en",
    htmlLang: "en",
    hreflang: "en",
    pathPrefix: "",
    languageName: "English",
    ogLocale: "en_US",
  },
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function isNonDefaultLocale(
  value: string,
): value is Exclude<Locale, "en"> {
  return (NON_DEFAULT_LOCALES as readonly string[]).includes(value);
}
