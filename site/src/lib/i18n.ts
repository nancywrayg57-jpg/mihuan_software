export const locales = ["zh-CN", "en-US", "ru-RU"] as const;
export const pageKeys = ["home", "products", "news", "careers", "about"] as const;

export type Locale = (typeof locales)[number];
export type PageKey = (typeof pageKeys)[number];

export interface LocaleRoute {
  code: Locale;
  htmlLang: Locale;
  label: string;
  path: string;
}

export const localeRoutes: Record<Locale, LocaleRoute> = {
  "zh-CN": {
    code: "zh-CN",
    htmlLang: "zh-CN",
    label: "中文",
    path: "/",
  },
  "en-US": {
    code: "en-US",
    htmlLang: "en-US",
    label: "English",
    path: "/en/",
  },
  "ru-RU": {
    code: "ru-RU",
    htmlLang: "ru-RU",
    label: "Русский",
    path: "/ru/",
  },
};

export const defaultLocale: Locale = "zh-CN";

const pageSegments: Record<PageKey, string> = {
  home: "",
  products: "products",
  news: "news",
  careers: "careers",
  about: "about",
};

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function isPageKey(value: string): value is PageKey {
  return pageKeys.includes(value as PageKey);
}

export function getLocaleRoute(locale: Locale): LocaleRoute {
  return localeRoutes[locale];
}

export function getPagePath(pageKey: PageKey, locale: Locale): string {
  const localeRoot = getLocaleRoute(locale).path;
  const segment = pageSegments[pageKey];

  if (pageKey === "home") {
    return localeRoot;
  }

  return `${localeRoot}${segment}`;
}

export function getProductDetailPath(slug: string, locale: Locale): string {
  const localeRoot = getLocaleRoute(locale).path;
  return `${localeRoot}products/${slug}/`;
}

export function getNewsDetailPath(slug: string, locale: Locale): string {
  const localeRoot = getLocaleRoute(locale).path;
  return `${localeRoot}news/${slug}/`;
}

export function getLanguageSwitchLinks(
  pageKey: PageKey,
  paths?: Record<Locale, string>,
): LocaleRoute[] {
  return locales.map((locale) => ({
    ...getLocaleRoute(locale),
    path: paths?.[locale] ?? getPagePath(pageKey, locale),
  }));
}
