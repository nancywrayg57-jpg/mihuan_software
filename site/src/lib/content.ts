import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { formatDate } from "./date";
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
type LocalizedStringList = Record<Locale, string[]>;
type LocalizedText = Record<Locale, string | string[]>;
type LocalizedSupportChannels = Record<Locale, SupportChannelContent[]>;
type HomeSectionKey =
  | "hero"
  | "product_matrix"
  | "brand_relationship"
  | "news_preview"
  | "careers_preview";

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

interface HomeSectionContent {
  sectionKey: HomeSectionKey;
  headline: LocalizedString;
  subheadline: LocalizedString;
  body: LocalizedText;
  media: LocalizedString;
  cta: LocalizedText;
}

interface ProductContent {
  slug: string;
  name: LocalizedString;
  summary: LocalizedString;
  features: LocalizedStringList;
  cta: LocalizedString;
}

interface NewsArticleContent {
  slug: string;
  category: LocalizedString;
  title: LocalizedString;
  summary: LocalizedString;
  publishDate: string;
}

interface JobPostingContent {
  jobId: string;
  title: LocalizedString;
  summary: LocalizedString;
  applyMethod: LocalizedString;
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
  hero: HomeSectionView;
  productMatrix: HomeSectionView;
  brandRelationship: HomeSectionView;
  newsPreview: HomeSectionView;
  careersPreview: HomeSectionView;
  products: ProductPreviewView[];
  newsArticles: NewsPreviewView[];
  jobPostings: JobPreviewView[];
  routes: HomeRoutes;
}

export interface NavigationItemView {
  key: PageKey;
  label: string;
  href: string;
  isCurrent: boolean;
}

export interface HomeSectionView {
  sectionKey: HomeSectionKey;
  headline: string;
  subheadline: string;
  body: string[];
  media: string;
  cta: string[];
}

export interface ProductPreviewView {
  slug: string;
  name: string;
  summary: string;
  valuePoints: string[];
  cta: string;
  href: string;
}

export interface NewsPreviewView {
  slug: string;
  category: string;
  title: string;
  summary: string;
  publishDate: string;
  formattedPublishDate: string;
  href: string;
}

export interface JobPreviewView {
  jobId: string;
  title: string;
  summary: string;
  applyMethod: string;
}

export interface HomeRoutes {
  products: string;
  news: string;
  careers: string;
  about: string;
  contact: string;
}

const contentIndex = loadContentIndex();
const siteConfig = parseSiteConfig(contentIndex["site_config.json"]);
const navigationEntries = parseNavigationEntries(contentIndex["navigation.json"]);
const pageSeoEntries = parsePageSeoEntries(contentIndex["page_seo.json"]);
const homeSectionEntries = parseHomeSectionEntries(contentIndex["home_sections.json"]);
const productEntries = parseProductEntries(contentIndex["products.json"]);
const newsArticleEntries = parseNewsArticleEntries(contentIndex["news_articles.json"]);
const jobPostingEntries = parseJobPostingEntries(contentIndex["job_postings.json"]);

export function getHomePageContent(locale: Locale): HomePageContent {
  const routes = getHomeRoutes(locale);

  return {
    siteConfig: getSiteConfig(locale),
    seo: getPageSeo("home", locale),
    hero: getHomeSection("hero", locale),
    productMatrix: getHomeSection("product_matrix", locale),
    brandRelationship: getHomeSection("brand_relationship", locale),
    newsPreview: getHomeSection("news_preview", locale),
    careersPreview: getHomeSection("careers_preview", locale),
    products: getProductPreviews(locale, routes.products),
    newsArticles: getNewsPreviews(locale, routes.news),
    jobPostings: getJobPreviews(locale),
    routes,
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

function getHomeRoutes(locale: Locale): HomeRoutes {
  return {
    products: getPagePath("products", locale),
    news: getPagePath("news", locale),
    careers: getPagePath("careers", locale),
    about: getPagePath("about", locale),
    contact: "#contact",
  };
}

function getHomeSection(sectionKey: HomeSectionKey, locale: Locale): HomeSectionView {
  const entry = homeSectionEntries.find((item) => item.sectionKey === sectionKey);
  if (!entry) {
    throw new Error(`Missing home section "${sectionKey}"`);
  }

  return {
    sectionKey: entry.sectionKey,
    headline: getLocalizedString(entry.headline, locale, `home_sections.${sectionKey}.headline`),
    subheadline: getLocalizedString(
      entry.subheadline,
      locale,
      `home_sections.${sectionKey}.subheadline`,
    ),
    body: getLocalizedText(entry.body, locale, `home_sections.${sectionKey}.body`),
    media: getLocalizedString(entry.media, locale, `home_sections.${sectionKey}.media`),
    cta: getLocalizedText(entry.cta, locale, `home_sections.${sectionKey}.cta`),
  };
}

function getProductPreviews(locale: Locale, productHref: string): ProductPreviewView[] {
  return productEntries.map((entry) => ({
    slug: entry.slug,
    name: getLocalizedString(entry.name, locale, `products.${entry.slug}.name`),
    summary: getLocalizedString(entry.summary, locale, `products.${entry.slug}.summary`),
    valuePoints: getLocalizedStringList(entry.features, locale, `products.${entry.slug}.features`).slice(
      0,
      3,
    ),
    cta: getLocalizedString(entry.cta, locale, `products.${entry.slug}.cta`),
    href: productHref,
  }));
}

function getNewsPreviews(locale: Locale, newsHref: string): NewsPreviewView[] {
  return [...newsArticleEntries]
    .sort((left, right) => {
      return getDateTimestamp(right.publishDate, `news_articles.${right.slug}.publish_date`) -
        getDateTimestamp(left.publishDate, `news_articles.${left.slug}.publish_date`);
    })
    .slice(0, 3)
    .map((entry) => ({
      slug: entry.slug,
      category: getLocalizedString(entry.category, locale, `news_articles.${entry.slug}.category`),
      title: getLocalizedString(entry.title, locale, `news_articles.${entry.slug}.title`),
      summary: getLocalizedString(entry.summary, locale, `news_articles.${entry.slug}.summary`),
      publishDate: entry.publishDate,
      formattedPublishDate: formatDate(entry.publishDate, locale),
      href: newsHref,
    }));
}

function getJobPreviews(locale: Locale): JobPreviewView[] {
  return jobPostingEntries.slice(0, 3).map((entry) => ({
    jobId: entry.jobId,
    title: getLocalizedString(entry.title, locale, `job_postings.${entry.jobId}.title`),
    summary: getLocalizedString(entry.summary, locale, `job_postings.${entry.jobId}.summary`),
    applyMethod: getLocalizedString(
      entry.applyMethod,
      locale,
      `job_postings.${entry.jobId}.apply_method`,
    ),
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

function parseHomeSectionEntries(value: unknown): HomeSectionContent[] {
  if (!Array.isArray(value)) {
    throw new Error("home_sections must be an array.");
  }

  return value.map((entry, index) => {
    const record = toRecord(entry, `home_sections[${index}]`);
    const sectionKey = toHomeSectionKey(record.section_key, `home_sections[${index}].section_key`);
    return {
      sectionKey,
      headline: toLocalizedString(record.headline, `home_sections[${index}].headline`),
      subheadline: toLocalizedString(record.subheadline, `home_sections[${index}].subheadline`),
      body: toLocalizedText(record.body, `home_sections[${index}].body`),
      media: toLocalizedString(record.media, `home_sections[${index}].media`),
      cta: toLocalizedText(record.cta, `home_sections[${index}].cta`),
    };
  });
}

function parseProductEntries(value: unknown): ProductContent[] {
  if (!Array.isArray(value)) {
    throw new Error("products must be an array.");
  }

  return value.map((entry, index) => {
    const record = toRecord(entry, `products[${index}]`);
    const slug = toStringValue(record.slug, `products[${index}].slug`);
    return {
      slug,
      name: toLocalizedString(record.name, `products[${index}].name`),
      summary: toLocalizedString(record.summary, `products[${index}].summary`),
      features: toLocalizedStringList(record.features, `products[${index}].features`),
      cta: toLocalizedString(record.cta, `products[${index}].cta`),
    };
  });
}

function parseNewsArticleEntries(value: unknown): NewsArticleContent[] {
  if (!Array.isArray(value)) {
    throw new Error("news_articles must be an array.");
  }

  return value.map((entry, index) => {
    const record = toRecord(entry, `news_articles[${index}]`);
    const slug = toStringValue(record.slug, `news_articles[${index}].slug`);
    return {
      slug,
      category: toLocalizedString(record.category, `news_articles[${index}].category`),
      title: toLocalizedString(record.title, `news_articles[${index}].title`),
      summary: toLocalizedString(record.summary, `news_articles[${index}].summary`),
      publishDate: toDateString(record.publish_date, `news_articles[${index}].publish_date`),
    };
  });
}

function parseJobPostingEntries(value: unknown): JobPostingContent[] {
  if (!Array.isArray(value)) {
    throw new Error("job_postings must be an array.");
  }

  return value.map((entry, index) => {
    const record = toRecord(entry, `job_postings[${index}]`);
    const jobId = toStringValue(record.job_id, `job_postings[${index}].job_id`);
    return {
      jobId,
      title: toLocalizedString(record.title, `job_postings[${index}].title`),
      summary: toLocalizedString(record.summary, `job_postings[${index}].summary`),
      applyMethod: toLocalizedString(record.apply_method, `job_postings[${index}].apply_method`),
    };
  });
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

function toHomeSectionKey(value: unknown, context: string): HomeSectionKey {
  const key = toStringValue(value, context);
  if (
    key !== "hero" &&
    key !== "product_matrix" &&
    key !== "brand_relationship" &&
    key !== "news_preview" &&
    key !== "careers_preview"
  ) {
    throw new Error(`${context} must be a supported home section key.`);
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

function toLocalizedStringList(value: unknown, context: string): LocalizedStringList {
  const record = toRecord(value, context);

  return locales.reduce<LocalizedStringList>((result, locale) => {
    const values = record[locale];
    if (!Array.isArray(values)) {
      throw new Error(`${context}.${locale} must be an array.`);
    }

    result[locale] = values.map((item, index) => {
      return toStringValue(item, `${context}.${locale}[${index}]`);
    });
    return result;
  }, {} as LocalizedStringList);
}

function toLocalizedText(value: unknown, context: string): LocalizedText {
  const record = toRecord(value, context);

  return locales.reduce<LocalizedText>((result, locale) => {
    const text = record[locale];
    if (Array.isArray(text)) {
      result[locale] = text.map((item, index) => {
        return toStringValue(item, `${context}.${locale}[${index}]`);
      });
      return result;
    }

    result[locale] = toStringValue(text, `${context}.${locale}`);
    return result;
  }, {} as LocalizedText);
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

function getLocalizedStringList(
  values: LocalizedStringList,
  locale: Locale,
  context: string,
): string[] {
  const value = values[locale];
  if (!value || value.length === 0) {
    throw new Error(`Missing localized list for ${context}.${locale}`);
  }

  return value;
}

function getLocalizedText(values: LocalizedText, locale: Locale, context: string): string[] {
  const value = values[locale];
  if (!value) {
    throw new Error(`Missing localized text for ${context}.${locale}`);
  }

  return Array.isArray(value) ? value : [value];
}

function toDateString(value: unknown, context: string): string {
  const date = toStringValue(value, context);
  getDateTimestamp(date, context);
  return date;
}

function getDateTimestamp(value: string, context: string): number {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    throw new Error(`${context} must be a valid date string.`);
  }

  return timestamp;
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
