export const locales = ["zh-CN", "en-US", "ru-RU"] as const;

export type Locale = (typeof locales)[number];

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

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function getLocaleRoute(locale: Locale): LocaleRoute {
  return localeRoutes[locale];
}
