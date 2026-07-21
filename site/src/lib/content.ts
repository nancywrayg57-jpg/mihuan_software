import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  getPagePath,
  isPageKey,
  locales,
  type Locale,
  type PageKey,
} from "./i18n";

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
type LocalizedSupportChannels = Record<Locale, SupportChannelContent[]>;

interface SiteConfigContent {
  domain: string;
  brandName: LocalizedString;
  relationStatement: LocalizedString;
  supportChannels: LocalizedSupportChannels;
  email: LocalizedString;
  icpText: LocalizedString;
  copyrightText: LocalizedString;
}

interface PageSeoContent {
  pageKey: string;
  title: LocalizedString;
  description: LocalizedString;
  canonicalPath: LocalizedString;
}

interface NavigationContent {
  key: PageKey;
  label: LocalizedString;
  order: number;
}

interface SupportChannelContent {
  key: string;
  label: string;
  value: string;
  status: string;
}

export interface SiteConfigView {
  domain: string;
  brandName: string;
  relationStatement: string;
  supportChannels: SupportChannelContent[];
  email: string;
  icpText: string;
  copyrightText: string;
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

export interface NavigationItemView {
  key: PageKey;
  label: string;
  href: string;
  isCurrent: boolean;
}

const contentIndex = loadContentIndex();
const siteConfig = parseSiteConfig(contentIndex["site_config.json"]);
const navigationEntries = parseNavigationEntries(contentIndex["navigation.json"]);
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
    supportChannels: siteConfig.supportChannels[locale],
    email: getLocalizedString(siteConfig.email, locale, "site_config.email"),
    icpText: getLocalizedString(siteConfig.icpText, locale, "site_config.icp_text"),
    copyrightText: getLocalizedString(
      siteConfig.copyrightText,
      locale,
      "site_config.copyright_text",
    ),
  };
}

export function getNavigation(locale: Locale, currentPageKey: PageKey): NavigationItemView[] {
  return navigationEntries.map((entry) => ({
    key: entry.key,
    label: getLocalizedString(entry.label, locale, `navigation.${entry.key}.label`),
    href: getPagePath(entry.key, locale),
    isCurrent: entry.key === currentPageKey,
  }));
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
    supportChannels: toLocalizedSupportChannels(
      record.support_channels,
      "site_config.support_channels",
    ),
    email: toLocalizedString(record.email, "site_config.email"),
    icpText: toLocalizedString(record.icp_text, "site_config.icp_text"),
    copyrightText: toLocalizedString(record.copyright_text, "site_config.copyright_text"),
  };
}

function parseNavigationEntries(value: unknown): NavigationContent[] {
  if (!Array.isArray(value)) {
    throw new Error("navigation must be an array.");
  }

  return value
    .map((entry, index) => {
      const record = toRecord(entry, `navigation[${index}]`);
      const key = toPageKey(record.key, `navigation[${index}].key`);
      return {
        key,
        label: toLocalizedString(record.label, `navigation[${index}].label`),
        order: toNumberValue(record.order, `navigation[${index}].order`),
      };
    })
    .sort((left, right) => left.order - right.order);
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

function toNumberValue(value: unknown, context: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${context} must be a finite number.`);
  }

  return value;
}

function toPageKey(value: unknown, context: string): PageKey {
  const key = toStringValue(value, context);
  if (!isPageKey(key)) {
    throw new Error(`${context} must be a supported page key.`);
  }

  return key;
}

function toLocalizedString(value: unknown, context: string): LocalizedString {
  const record = toRecord(value, context);

  return locales.reduce<LocalizedString>((result, locale) => {
    result[locale] = toStringValue(record[locale], `${context}.${locale}`);
    return result;
  }, {} as LocalizedString);
}

function toLocalizedSupportChannels(value: unknown, context: string): LocalizedSupportChannels {
  const record = toRecord(value, context);

  return locales.reduce<LocalizedSupportChannels>((result, locale) => {
    const channels = record[locale];
    if (!Array.isArray(channels)) {
      throw new Error(`${context}.${locale} must be an array.`);
    }

    result[locale] = channels.map((channel, index) => {
      const channelRecord = toRecord(channel, `${context}.${locale}[${index}]`);
      return {
        key: toStringValue(channelRecord.key, `${context}.${locale}[${index}].key`),
        label: toStringValue(channelRecord.label, `${context}.${locale}[${index}].label`),
        value: toStringValue(channelRecord.value, `${context}.${locale}[${index}].value`),
        status: toStringValue(channelRecord.status, `${context}.${locale}[${index}].status`),
      };
    });
    return result;
  }, {} as LocalizedSupportChannels);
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
