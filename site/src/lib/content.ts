import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { locales, type Locale } from "./i18n";

const contentFileNames = [
  "site_config.json",
  "navigation.json",
  "page_seo.json",
  "home_sections.json",
  "products.json",
  "news_articles.json",
  "job_postings.json",
  "about_sections.json",
] as const;

type ContentFileName = (typeof contentFileNames)[number];
type ContentIndex = Record<ContentFileName, unknown>;
type LocalizedString = Record<Locale, string>;

interface SiteConfigContent {
  domain: string;
  brandName: LocalizedString;
  relationStatement: LocalizedString;
}

interface PageSeoContent {
  pageKey: string;
  title: LocalizedString;
  description: LocalizedString;
  canonicalPath: LocalizedString;
}

export interface SiteConfigView {
  domain: string;
  brandName: string;
  relationStatement: string;
}

export interface PageSeoView {
  title: string;
  description: string;
  canonicalPath: string;
  alternates: Record<Locale, string>;
}

export interface HomePageContent {
  siteConfig: SiteConfigView;
  seo: PageSeoView;
}

const contentIndex = loadContentIndex();
const siteConfig = parseSiteConfig(contentIndex["site_config.json"]);
const pageSeoEntries = parsePageSeoEntries(contentIndex["page_seo.json"]);

export function getHomePageContent(locale: Locale): HomePageContent {
  return {
    siteConfig: getSiteConfig(locale),
    seo: getPageSeo("home", locale),
  };
}

export function getSiteConfig(locale: Locale): SiteConfigView {
  return {
    domain: siteConfig.domain,
    brandName: getLocalizedString(siteConfig.brandName, locale, "site_config.brand_name"),
    relationStatement: getLocalizedString(
      siteConfig.relationStatement,
      locale,
      "site_config.relation_statement",
    ),
  };
}

export function getPageSeo(pageKey: string, locale: Locale): PageSeoView {
  const entry = pageSeoEntries.find((item) => item.pageKey === pageKey);
  if (!entry) {
    throw new Error(`Missing page_seo entry for page_key "${pageKey}"`);
  }

  const alternates = locales.reduce<Record<Locale, string>>((result, alternateLocale) => {
    result[alternateLocale] = normalizeCanonicalPath(
      pageKey,
      alternateLocale,
      getLocalizedString(entry.canonicalPath, alternateLocale, `page_seo.${pageKey}.canonical_path`),
    );
    return result;
  }, {} as Record<Locale, string>);

  return {
    title: getLocalizedString(entry.title, locale, `page_seo.${pageKey}.title`),
    description: getLocalizedString(entry.description, locale, `page_seo.${pageKey}.description`),
    canonicalPath: alternates[locale],
    alternates,
  };
}

function loadContentIndex(): ContentIndex {
  const contentDir = resolveContentDir();

  return contentFileNames.reduce<ContentIndex>((result, fileName) => {
    const filePath = join(contentDir, fileName);
    const raw = readFileSync(filePath, "utf8");
    result[fileName] = JSON.parse(raw) as unknown;
    return result;
  }, {} as ContentIndex);
}

function resolveContentDir(): string {
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    process.cwd(),
    resolve(process.cwd(), ".."),
    resolve(moduleDir, "../../.."),
    resolve(moduleDir, "../../../.."),
  ];

  const repoRoot = candidates.find((candidate) => {
    return existsSync(join(candidate, "content", "site_config.json"));
  });

  if (!repoRoot) {
    throw new Error("Unable to locate repository content directory.");
  }

  return join(repoRoot, "content");
}

function parseSiteConfig(value: unknown): SiteConfigContent {
  const record = toRecord(value, "site_config");
  return {
    domain: toStringValue(record.domain, "site_config.domain"),
    brandName: toLocalizedString(record.brand_name, "site_config.brand_name"),
    relationStatement: toLocalizedString(
      record.relation_statement,
      "site_config.relation_statement",
    ),
  };
}

function parsePageSeoEntries(value: unknown): PageSeoContent[] {
  if (!Array.isArray(value)) {
    throw new Error("page_seo must be an array.");
  }

  return value.map((entry, index) => {
    const record = toRecord(entry, `page_seo[${index}]`);
    return {
      pageKey: toStringValue(record.page_key, `page_seo[${index}].page_key`),
      title: toLocalizedString(record.title, `page_seo[${index}].title`),
      description: toLocalizedString(record.description, `page_seo[${index}].description`),
      canonicalPath: toLocalizedString(record.canonical_path, `page_seo[${index}].canonical_path`),
    };
  });
}

function toRecord(value: unknown, context: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${context} must be an object.`);
  }

  return value as Record<string, unknown>;
}

function toStringValue(value: unknown, context: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${context} must be a non-empty string.`);
  }

  return value;
}

function toLocalizedString(value: unknown, context: string): LocalizedString {
  const record = toRecord(value, context);

  return locales.reduce<LocalizedString>((result, locale) => {
    result[locale] = toStringValue(record[locale], `${context}.${locale}`);
    return result;
  }, {} as LocalizedString);
}

function getLocalizedString(values: LocalizedString, locale: Locale, context: string): string {
  const value = values[locale];
  if (!value) {
    throw new Error(`Missing localized value for ${context}.${locale}`);
  }

  return value;
}

function normalizeCanonicalPath(pageKey: string, locale: Locale, canonicalPath: string): string {
  if (pageKey !== "home") {
    return canonicalPath;
  }

  if (locale === "zh-CN") {
    return "/";
  }

  if (locale === "en-US") {
    return "/en/";
  }

  return "/ru/";
}
