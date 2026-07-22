import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { formatDate } from "./date";
import {
  getNewsDetailPath,
  getProductDetailPath,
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
type LocalizedProductAssets = Record<Locale, ProductAssetContent>;
type HomeSectionKey =
  | "hero"
  | "product_matrix"
  | "brand_relationship"
  | "news_preview"
  | "careers_preview";
type AboutSectionKey =
  | "hero"
  | "brand_positioning"
  | "company_background"
  | "entity_statement"
  | "values";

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
  scenarios: LocalizedStringList;
  assets: LocalizedProductAssets;
  cta: LocalizedString;
}

interface AboutSectionContent {
  sectionKey: AboutSectionKey;
  title: LocalizedString;
  content: LocalizedString;
  media: LocalizedString;
}

interface NewsArticleContent {
  slug: string;
  category: LocalizedString;
  title: LocalizedString;
  summary: LocalizedString;
  publishDate: string;
  cover: LocalizedString;
  body: LocalizedStringList;
}

interface JobPostingContent {
  jobId: string;
  title: LocalizedString;
  location: LocalizedString;
  jobType: LocalizedString;
  summary: LocalizedString;
  responsibilities: LocalizedStringList;
  requirements: LocalizedStringList;
  applyMethod: LocalizedString;
}

interface SupportChannelContent {
  key: string;
  label: string;
  value: string;
  status: string;
}

interface ProductAssetContent {
  page: string;
  media: string;
}

export interface SiteConfigView {
  domain: string;
  brandName: string;
  relationStatement: string;
  supportChannels: SupportChannelContent[];
  footerSupportChannels: SupportChannelContent[];
  email: string;
  emailHref: string;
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
  locale: Locale;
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

export interface ProductsPageContent {
  locale: Locale;
  siteConfig: SiteConfigView;
  seo: PageSeoView;
  breadcrumbs: BreadcrumbItemView[];
  labels: ProductsPageLabels;
  products: ProductDetailView[];
  routes: ProductsRoutes;
}

export interface ProductDetailPageContent {
  locale: Locale;
  siteConfig: SiteConfigView;
  seo: PageSeoView;
  breadcrumbs: BreadcrumbItemView[];
  labels: ProductsPageLabels;
  product: ProductDetailView;
  routes: ProductDetailRoutes;
}

export interface AboutPageContent {
  siteConfig: SiteConfigView;
  seo: PageSeoView;
  breadcrumbs: BreadcrumbItemView[];
  labels: AboutPageLabels;
  hero: AboutSectionView;
  brandPositioning: AboutSectionView;
  companyBackground: AboutSectionView;
  entityStatement: AboutSectionView;
  values: AboutSectionView;
  routes: AboutRoutes;
}

export interface NewsPageContent {
  siteConfig: SiteConfigView;
  seo: PageSeoView;
  breadcrumbs: BreadcrumbItemView[];
  labels: NewsPageLabels;
  categories: NewsCategoryView[];
  articles: NewsArticleView[];
  routes: NewsRoutes;
}

export interface NewsDetailPageContent {
  siteConfig: SiteConfigView;
  seo: PageSeoView;
  breadcrumbs: BreadcrumbItemView[];
  labels: NewsPageLabels;
  article: NewsArticleDetailView;
  routes: NewsRoutes;
}

export interface CareersPageContent {
  siteConfig: SiteConfigView;
  seo: PageSeoView;
  breadcrumbs: BreadcrumbItemView[];
  labels: CareersPageLabels;
  jobs: CareerJobView[];
  processSteps: string[];
  routes: CareersRoutes;
}

export interface NavigationItemView {
  key: PageKey;
  label: string;
  href: string;
  isCurrent: boolean;
}

export interface BreadcrumbItemView {
  label: string;
  href?: string;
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

export interface ProductDetailView {
  slug: string;
  anchorId: string;
  detailHref: string;
  name: string;
  summary: string;
  features: string[];
  scenarios: string[];
  cta: string;
  mediaLabel: string;
}

export interface AboutSectionView {
  sectionKey: AboutSectionKey;
  title: string;
  content: string;
  media: string;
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

export interface NewsArticleView {
  slug: string;
  categoryKey: string;
  category: string;
  title: string;
  summary: string;
  publishDate: string;
  formattedPublishDate: string;
  href: string;
}

export interface NewsArticleDetailView extends NewsArticleView {
  body: string[];
}

export interface NewsCategoryView {
  key: string;
  label: string;
  count: number;
}

export interface JobPreviewView {
  jobId: string;
  title: string;
  summary: string;
  applyMethod: string;
}

export interface CareerJobView {
  jobId: string;
  title: string;
  location: string;
  jobType: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  applyMethod: string;
}

export interface HomeRoutes {
  products: string;
  news: string;
  careers: string;
  about: string;
  contact: string;
}

export interface ProductsRoutes {
  products: string;
  about: string;
  contact: string;
}

export interface ProductDetailRoutes {
  products: string;
  about: string;
  contact: string;
}

export interface AboutRoutes {
  about: string;
  contact: string;
}

export interface NewsRoutes {
  news: string;
  about: string;
  contact: string;
}

export interface CareersRoutes {
  careers: string;
  about: string;
  contact: string;
}

export interface ProductsPageLabels {
  eyebrow: string;
  primaryCta: string;
  contactCta: string;
  productCountLabel: string;
  capabilityMetricLabel: string;
  scenarioMetricLabel: string;
  anchorNavLabel: string;
  overviewTitle: string;
  overviewIntro: string;
  useCasesTitle: string;
  capabilitiesTitle: string;
  scenariosTitle: string;
  materialTitle: string;
  materialPending: string;
  inPageDetailLabel: string;
  detailPageLabel: string;
  detailReturnLabel: string;
  contactTitle: string;
  contactBody: string;
  contactPrimary: string;
  contactSecondary: string;
}

export interface AboutPageLabels {
  eyebrow: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  brandIntroTitle: string;
  brandPositioningTitle: string;
  brandImageTitle: string;
  companyBackgroundTitle: string;
  entityStatementTitle: string;
  contactTitle: string;
  contactBody: string;
  emailLabel: string;
  supportChannelsTitle: string;
  offlineInfoTitle: string;
  offlineInfoPending: string;
  supportStatusLabel: string;
  contactReturnLabel: string;
}

export interface NewsPageLabels {
  eyebrow: string;
  heroTitle: string;
  heroIntro: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  articleCountLabel: string;
  categoryCountLabel: string;
  categoriesTitle: string;
  listTitle: string;
  coverSlotLabel: string;
  coverPending: string;
  detailStatusLabel: string;
  detailPending: string;
  detailTemplateTitle: string;
  contactTitle: string;
  contactBody: string;
  contactPrimary: string;
  contactSecondary: string;
}

export interface CareersPageLabels {
  eyebrow: string;
  heroTitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  roleCountLabel: string;
  brandTitle: string;
  brandIntroTitle: string;
  relationTitle: string;
  jobsTitle: string;
  jobsIntro: string;
  locationLabel: string;
  jobTypeLabel: string;
  detailsSummaryLabel: string;
  responsibilitiesTitle: string;
  requirementsTitle: string;
  applyMethodTitle: string;
  processTitle: string;
  processIntro: string;
  emailTitle: string;
  contactTitle: string;
  contactBody: string;
  contactPrimary: string;
  contactSecondary: string;
  supplementalTitle: string;
  supplementalBody: string;
  supplementalPending: string;
}

const contentIndex = loadContentIndex();
const siteConfig = parseSiteConfig(contentIndex["site_config.json"]);
const navigationEntries = parseNavigationEntries(contentIndex["navigation.json"]);
const pageSeoEntries = parsePageSeoEntries(contentIndex["page_seo.json"]);
const homeSectionEntries = parseHomeSectionEntries(contentIndex["home_sections.json"]);
const productEntries = parseProductEntries(contentIndex["products.json"]);
const newsArticleEntries = parseNewsArticleEntries(contentIndex["news_articles.json"]);
const jobPostingEntries = parseJobPostingEntries(contentIndex["job_postings.json"]);
const aboutSectionEntries = parseAboutSectionEntries(contentIndex["about_sections.json"]);

export function getHomePageContent(locale: Locale): HomePageContent {
  const routes = getHomeRoutes(locale);

  return {
    locale,
    siteConfig: getSiteConfig(locale),
    seo: getPageSeo("home", locale),
    hero: getHomeSection("hero", locale),
    productMatrix: getHomeSection("product_matrix", locale),
    brandRelationship: getHomeSection("brand_relationship", locale),
    newsPreview: getHomeSection("news_preview", locale),
    careersPreview: getHomeSection("careers_preview", locale),
    products: getProductPreviews(locale, routes.products),
    newsArticles: getNewsPreviews(locale),
    jobPostings: getJobPreviews(locale),
    routes,
  };
}

export function getProductsPageContent(locale: Locale): ProductsPageContent {
  const routes = getProductsRoutes(locale);

  return {
    locale,
    siteConfig: getSiteConfig(locale),
    seo: getPageSeo("products", locale),
    breadcrumbs: getBreadcrumbs("products", locale),
    labels: getProductsPageLabels(locale),
    products: getProductDetails(locale),
    routes,
  };
}

export function getProductDetailPageContent(locale: Locale, slug: string): ProductDetailPageContent {
  const entry = getProductEntry(slug);
  const product = getProductDetailView(entry, locale);
  const routes = getProductDetailRoutes(locale);

  return {
    locale,
    siteConfig: getSiteConfig(locale),
    seo: getProductDetailSeo(entry, locale),
    breadcrumbs: getProductDetailBreadcrumbs(product, locale),
    labels: getProductsPageLabels(locale),
    product,
    routes,
  };
}

export function getProductSlugs(): string[] {
  return productEntries.map((entry) => entry.slug);
}

export function getAboutPageContent(locale: Locale): AboutPageContent {
  const routes = getAboutRoutes(locale);

  return {
    siteConfig: getSiteConfig(locale),
    seo: getPageSeo("about", locale),
    breadcrumbs: getBreadcrumbs("about", locale),
    labels: getAboutPageLabels(locale),
    hero: getAboutSection("hero", locale),
    brandPositioning: getAboutSection("brand_positioning", locale),
    companyBackground: getAboutSection("company_background", locale),
    entityStatement: getAboutSection("entity_statement", locale),
    values: getAboutSection("values", locale),
    routes,
  };
}

export function getNewsPageContent(locale: Locale): NewsPageContent {
  const routes = getNewsRoutes(locale);

  return {
    siteConfig: getSiteConfig(locale),
    seo: getPageSeo("news", locale),
    breadcrumbs: getBreadcrumbs("news", locale),
    labels: getNewsPageLabels(locale),
    categories: getNewsCategories(locale),
    articles: getNewsArticles(locale),
    routes,
  };
}

export function getNewsDetailPageContent(locale: Locale, slug: string): NewsDetailPageContent {
  const entry = getNewsEntry(slug);
  const article = getNewsArticleDetailView(entry, locale);
  const routes = getNewsRoutes(locale);

  return {
    siteConfig: getSiteConfig(locale),
    seo: getNewsDetailSeo(entry, locale),
    breadcrumbs: getNewsDetailBreadcrumbs(article, locale),
    labels: getNewsPageLabels(locale),
    article,
    routes,
  };
}

export function getNewsSlugs(): string[] {
  return newsArticleEntries.map((entry) => entry.slug);
}

export function getCareersPageContent(locale: Locale): CareersPageContent {
  const routes = getCareersRoutes(locale);
  const jobs = getCareerJobs(locale);

  return {
    siteConfig: getSiteConfig(locale),
    seo: getPageSeo("careers", locale),
    breadcrumbs: getBreadcrumbs("careers", locale),
    labels: getCareersPageLabels(locale),
    jobs,
    processSteps: getCareerProcessSteps(jobs),
    routes,
  };
}

export function getSiteConfig(locale: Locale): SiteConfigView {
  const email = getLocalizedString(siteConfig.email, locale, "site_config.email");

  return {
    domain: siteConfig.domain,
    brandName: getLocalizedString(siteConfig.brandName, locale, "site_config.brand_name"),
    relationStatement: getLocalizedString(
      siteConfig.relationStatement,
      locale,
      "site_config.relation_statement",
    ),
    supportChannels: siteConfig.supportChannels[locale].filter(isConfirmedSupportChannel),
    footerSupportChannels: siteConfig.supportChannels[locale],
    email,
    emailHref: `mailto:${email}`,
    icpText: getLocalizedString(siteConfig.icpText, locale, "site_config.icp_text"),
    copyrightText: getLocalizedString(
      siteConfig.copyrightText,
      locale,
      "site_config.copyright_text",
    ),
  };
}

function isConfirmedSupportChannel(channel: SupportChannelContent): boolean {
  return channel.status === "confirmed";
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

function getProductsRoutes(locale: Locale): ProductsRoutes {
  return {
    products: getPagePath("products", locale),
    about: getPagePath("about", locale),
    contact: "#contact",
  };
}

function getProductDetailRoutes(locale: Locale): ProductDetailRoutes {
  const products = getPagePath("products", locale);
  const about = getPagePath("about", locale);

  return {
    products,
    about,
    contact: `${about}#contact`,
  };
}

function getAboutRoutes(locale: Locale): AboutRoutes {
  return {
    about: getPagePath("about", locale),
    contact: "#contact",
  };
}

function getNewsRoutes(locale: Locale): NewsRoutes {
  const about = getPagePath("about", locale);

  return {
    news: getPagePath("news", locale),
    about,
    contact: `${about}#contact`,
  };
}

function getCareersRoutes(locale: Locale): CareersRoutes {
  const about = getPagePath("about", locale);

  return {
    careers: getPagePath("careers", locale),
    about,
    contact: `${about}#contact`,
  };
}

function getBreadcrumbs(pageKey: PageKey, locale: Locale): BreadcrumbItemView[] {
  if (pageKey === "home") {
    return [];
  }

  return [
    {
      label: getNavigationLabel("home", locale),
      href: getPagePath("home", locale),
    },
    {
      label: getNavigationLabel(pageKey, locale),
    },
  ];
}

function getNavigationLabel(pageKey: PageKey, locale: Locale): string {
  const entry = navigationEntries.find((item) => item.key === pageKey);
  if (!entry) {
    throw new Error(`Missing navigation entry for page key "${pageKey}"`);
  }

  return getLocalizedString(entry.label, locale, `navigation.${pageKey}.label`);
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

function getAboutSection(sectionKey: AboutSectionKey, locale: Locale): AboutSectionView {
  const entry = aboutSectionEntries.find((item) => item.sectionKey === sectionKey);
  if (!entry) {
    throw new Error(`Missing about section "${sectionKey}"`);
  }

  return {
    sectionKey: entry.sectionKey,
    title: getLocalizedString(entry.title, locale, `about_sections.${sectionKey}.title`),
    content: getLocalizedString(entry.content, locale, `about_sections.${sectionKey}.content`),
    media: getLocalizedString(entry.media, locale, `about_sections.${sectionKey}.media`),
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

function getProductDetails(locale: Locale): ProductDetailView[] {
  return productEntries.map((entry) => getProductDetailView(entry, locale));
}

function getProductAnchorId(slug: string): string {
  return `product-${slug}`;
}

function getProductEntry(slug: string): ProductContent {
  const entry = productEntries.find((product) => product.slug === slug);
  if (!entry) {
    throw new Error(`Missing product entry for slug "${slug}"`);
  }

  return entry;
}

function getProductDetailView(entry: ProductContent, locale: Locale): ProductDetailView {
  const asset = getLocalizedProductAsset(entry.assets, locale, `products.${entry.slug}.assets`);

  return {
    slug: entry.slug,
    anchorId: getProductAnchorId(entry.slug),
    detailHref: getProductDetailPath(entry.slug, locale),
    name: getLocalizedString(entry.name, locale, `products.${entry.slug}.name`),
    summary: getLocalizedString(entry.summary, locale, `products.${entry.slug}.summary`),
    features: getLocalizedStringList(entry.features, locale, `products.${entry.slug}.features`),
    scenarios: getLocalizedStringList(entry.scenarios, locale, `products.${entry.slug}.scenarios`),
    cta: getLocalizedString(entry.cta, locale, `products.${entry.slug}.cta`),
    mediaLabel: asset.media,
  };
}

function getProductDetailSeo(entry: ProductContent, locale: Locale): PageSeoView {
  const alternates = locales.reduce<Record<Locale, string>>((result, alternateLocale) => {
    result[alternateLocale] = getProductDetailPath(entry.slug, alternateLocale);
    return result;
  }, {} as Record<Locale, string>);

  return {
    title: getLocalizedString(entry.name, locale, `products.${entry.slug}.name`),
    description: getLocalizedString(entry.summary, locale, `products.${entry.slug}.summary`),
    canonicalPath: alternates[locale],
    alternates,
  };
}

function getProductDetailBreadcrumbs(
  product: ProductDetailView,
  locale: Locale,
): BreadcrumbItemView[] {
  return [
    {
      label: getNavigationLabel("home", locale),
      href: getPagePath("home", locale),
    },
    {
      label: getNavigationLabel("products", locale),
      href: getPagePath("products", locale),
    },
    {
      label: product.name,
    },
  ];
}

function getNewsPreviews(locale: Locale): NewsPreviewView[] {
  return getSortedNewsArticleEntries()
    .slice(0, 3)
    .map((entry) => ({
      slug: entry.slug,
      category: getLocalizedString(entry.category, locale, `news_articles.${entry.slug}.category`),
      title: getLocalizedString(entry.title, locale, `news_articles.${entry.slug}.title`),
      summary: getLocalizedString(entry.summary, locale, `news_articles.${entry.slug}.summary`),
      publishDate: entry.publishDate,
      formattedPublishDate: formatDate(entry.publishDate, locale),
      href: getNewsDetailPath(entry.slug, locale),
    }));
}

function getNewsArticles(locale: Locale): NewsArticleView[] {
  return getSortedNewsArticleEntries().map((entry) => getNewsArticleView(entry, locale));
}

function getNewsCategories(locale: Locale): NewsCategoryView[] {
  const categories = new Map<string, NewsCategoryView>();

  for (const entry of getSortedNewsArticleEntries()) {
    const key = toDataSlug(
      getLocalizedString(entry.category, "en-US", `news_articles.${entry.slug}.category`),
    );
    const label = getLocalizedString(entry.category, locale, `news_articles.${entry.slug}.category`);
    const current = categories.get(key);

    if (current) {
      current.count += 1;
    } else {
      categories.set(key, { key, label, count: 1 });
    }
  }

  return Array.from(categories.values());
}

function getSortedNewsArticleEntries(): NewsArticleContent[] {
  return [...newsArticleEntries].sort((left, right) => {
    return getDateTimestamp(right.publishDate, `news_articles.${right.slug}.publish_date`) -
      getDateTimestamp(left.publishDate, `news_articles.${left.slug}.publish_date`);
  });
}

function getNewsEntry(slug: string): NewsArticleContent {
  const entry = newsArticleEntries.find((article) => article.slug === slug);
  if (!entry) {
    throw new Error(`Missing news article entry for slug "${slug}"`);
  }

  return entry;
}

function getNewsArticleView(entry: NewsArticleContent, locale: Locale): NewsArticleView {
  const category = getLocalizedString(entry.category, locale, `news_articles.${entry.slug}.category`);
  const categoryKey = toDataSlug(
    getLocalizedString(entry.category, "en-US", `news_articles.${entry.slug}.category`),
  );

  return {
    slug: entry.slug,
    categoryKey,
    category,
    title: getLocalizedString(entry.title, locale, `news_articles.${entry.slug}.title`),
    summary: getLocalizedString(entry.summary, locale, `news_articles.${entry.slug}.summary`),
    publishDate: entry.publishDate,
    formattedPublishDate: formatDate(entry.publishDate, locale),
    href: getNewsDetailPath(entry.slug, locale),
  };
}

function getNewsArticleDetailView(
  entry: NewsArticleContent,
  locale: Locale,
): NewsArticleDetailView {
  return {
    ...getNewsArticleView(entry, locale),
    body: getLocalizedStringList(entry.body, locale, `news_articles.${entry.slug}.body`),
  };
}

function getNewsDetailSeo(entry: NewsArticleContent, locale: Locale): PageSeoView {
  const alternates = locales.reduce<Record<Locale, string>>((result, alternateLocale) => {
    result[alternateLocale] = getNewsDetailPath(entry.slug, alternateLocale);
    return result;
  }, {} as Record<Locale, string>);

  return {
    title: getLocalizedString(entry.title, locale, `news_articles.${entry.slug}.title`),
    description: getLocalizedString(entry.summary, locale, `news_articles.${entry.slug}.summary`),
    canonicalPath: alternates[locale],
    alternates,
  };
}

function getNewsDetailBreadcrumbs(
  article: NewsArticleDetailView,
  locale: Locale,
): BreadcrumbItemView[] {
  return [
    {
      label: getNavigationLabel("home", locale),
      href: getPagePath("home", locale),
    },
    {
      label: getNavigationLabel("news", locale),
      href: getPagePath("news", locale),
    },
    {
      label: article.title,
    },
  ];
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

function getCareerJobs(locale: Locale): CareerJobView[] {
  return jobPostingEntries.map((entry) => ({
    jobId: entry.jobId,
    title: getLocalizedString(entry.title, locale, `job_postings.${entry.jobId}.title`),
    location: getLocalizedString(entry.location, locale, `job_postings.${entry.jobId}.location`),
    jobType: getLocalizedString(entry.jobType, locale, `job_postings.${entry.jobId}.job_type`),
    summary: getLocalizedString(entry.summary, locale, `job_postings.${entry.jobId}.summary`),
    responsibilities: getLocalizedStringList(
      entry.responsibilities,
      locale,
      `job_postings.${entry.jobId}.responsibilities`,
    ),
    requirements: getLocalizedStringList(
      entry.requirements,
      locale,
      `job_postings.${entry.jobId}.requirements`,
    ),
    applyMethod: getLocalizedString(entry.applyMethod, locale, `job_postings.${entry.jobId}.apply_method`),
  }));
}

function getCareerProcessSteps(jobs: CareerJobView[]): string[] {
  const firstJob = jobs[0];
  if (!firstJob) {
    return [];
  }

  return firstJob.applyMethod.split("→").map((step) => step.trim()).filter(Boolean);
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
      scenarios: toLocalizedStringList(record.scenarios, `products[${index}].scenarios`),
      assets: toLocalizedProductAssets(record.assets, `products[${index}].assets`),
      cta: toLocalizedString(record.cta, `products[${index}].cta`),
    };
  });
}

function parseAboutSectionEntries(value: unknown): AboutSectionContent[] {
  if (!Array.isArray(value)) {
    throw new Error("about_sections must be an array.");
  }

  return value.map((entry, index) => {
    const record = toRecord(entry, `about_sections[${index}]`);
    const sectionKey = toAboutSectionKey(record.section_key, `about_sections[${index}].section_key`);
    return {
      sectionKey,
      title: toLocalizedString(record.title, `about_sections[${index}].title`),
      content: toLocalizedString(record.content, `about_sections[${index}].content`),
      media: toLocalizedString(record.media, `about_sections[${index}].media`),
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
      cover: toLocalizedString(record.cover, `news_articles[${index}].cover`),
      body: toLocalizedStringList(record.body, `news_articles[${index}].body`),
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
      location: toLocalizedString(record.location, `job_postings[${index}].location`),
      jobType: toLocalizedString(record.job_type, `job_postings[${index}].job_type`),
      summary: toLocalizedString(record.summary, `job_postings[${index}].summary`),
      responsibilities: toLocalizedStringList(
        record.responsibilities,
        `job_postings[${index}].responsibilities`,
      ),
      requirements: toLocalizedStringList(record.requirements, `job_postings[${index}].requirements`),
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

function toAboutSectionKey(value: unknown, context: string): AboutSectionKey {
  const key = toStringValue(value, context);
  if (
    key !== "hero" &&
    key !== "brand_positioning" &&
    key !== "company_background" &&
    key !== "entity_statement" &&
    key !== "values"
  ) {
    throw new Error(`${context} must be a supported about section key.`);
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

function toLocalizedProductAssets(value: unknown, context: string): LocalizedProductAssets {
  const record = toRecord(value, context);

  return locales.reduce<LocalizedProductAssets>((result, locale) => {
    result[locale] = toProductAsset(record[locale], `${context}.${locale}`);
    return result;
  }, {} as LocalizedProductAssets);
}

function toProductAsset(value: unknown, context: string): ProductAssetContent {
  const record = toRecord(value, context);

  return {
    page: toStringValue(record.page, `${context}.page`),
    media: toStringValue(record.media, `${context}.media`),
  };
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

function getLocalizedProductAsset(
  values: LocalizedProductAssets,
  locale: Locale,
  context: string,
): ProductAssetContent {
  const value = values[locale];
  if (!value) {
    throw new Error(`Missing localized product asset for ${context}.${locale}`);
  }

  return value;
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
  if (isPageKey(pageKey)) {
    return getPagePath(pageKey, locale);
  }

  return canonicalPath;
}

function toDataSlug(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!slug) {
    throw new Error(`Unable to derive data slug from "${value}".`);
  }

  return slug;
}

function getProductsPageLabels(locale: Locale): ProductsPageLabels {
  const labels: Record<Locale, ProductsPageLabels> = {
    "zh-CN": {
      eyebrow: "产品介绍",
      primaryCta: "查看产品矩阵",
      contactCta: "咨询合作",
      productCountLabel: "项产品与服务",
      capabilityMetricLabel: "能力点",
      scenarioMetricLabel: "场景价值",
      anchorNavLabel: "产品二级导航",
      overviewTitle: "产品矩阵",
      overviewIntro: "以下七项产品与服务来自内容矩阵，按名称、简述和核心用途组织。",
      useCasesTitle: "核心用途",
      capabilitiesTitle: "核心能力",
      scenariosTitle: "场景价值",
      materialTitle: "素材展示预留",
      materialPending: "暂无授权图片资产，当前仅保留结构化素材位。",
      inPageDetailLabel: "页内详情",
      detailPageLabel: "查看详情",
      detailReturnLabel: "返回产品导航",
      contactTitle: "咨询产品与服务",
      contactBody: "可通过关于我们页面、页脚邮箱或全局客服浮层查看当前公开联系方式。",
      contactPrimary: "查看关于我们",
      contactSecondary: "返回产品矩阵",
    },
    "en-US": {
      eyebrow: "Products",
      primaryCta: "View Product Matrix",
      contactCta: "Contact for Cooperation",
      productCountLabel: "products and services",
      capabilityMetricLabel: "capability points",
      scenarioMetricLabel: "scenario values",
      anchorNavLabel: "Product section navigation",
      overviewTitle: "Product Matrix",
      overviewIntro:
        "The seven products and services below come from the content matrix and are organized by name, summary and core use cases.",
      useCasesTitle: "Core Use Cases",
      capabilitiesTitle: "Core Capabilities",
      scenariosTitle: "Scenario Value",
      materialTitle: "Media Slot Reserved",
      materialPending:
        "No authorized image assets are available yet; this page only reserves a structured media slot.",
      inPageDetailLabel: "In-page Details",
      detailPageLabel: "View Details",
      detailReturnLabel: "Back to Product Navigation",
      contactTitle: "Consult Products and Services",
      contactBody:
        "Use the About page, footer email or global support panel to review the current public contact channels.",
      contactPrimary: "View About Page",
      contactSecondary: "Back to Product Matrix",
    },
    "ru-RU": {
      eyebrow: "Продукты",
      primaryCta: "Смотреть матрицу продуктов",
      contactCta: "Консультация по сотрудничеству",
      productCountLabel: "продуктов и услуг",
      capabilityMetricLabel: "пункты возможностей",
      scenarioMetricLabel: "ценность сценариев",
      anchorNavLabel: "Навигация по разделам продуктов",
      overviewTitle: "Матрица продуктов",
      overviewIntro:
        "Семь продуктов и услуг ниже взяты из матрицы контента и организованы по названию, описанию и ключевым сценариям.",
      useCasesTitle: "Ключевые сценарии",
      capabilitiesTitle: "Ключевые возможности",
      scenariosTitle: "Ценность сценариев",
      materialTitle: "Зарезервированный медиа-блок",
      materialPending:
        "Авторизованные изображения пока отсутствуют; на странице сохранен только структурированный медиа-блок.",
      inPageDetailLabel: "Детали на странице",
      detailPageLabel: "Смотреть детали",
      detailReturnLabel: "Вернуться к навигации по продуктам",
      contactTitle: "Консультация по продуктам и услугам",
      contactBody:
        "Актуальные публичные контакты доступны на странице о компании, в почте в подвале и в глобальной панели поддержки.",
      contactPrimary: "О компании",
      contactSecondary: "Назад к матрице продуктов",
    },
  };

  return labels[locale];
}

function getAboutPageLabels(locale: Locale): AboutPageLabels {
  const labels: Record<Locale, AboutPageLabels> = {
    "zh-CN": {
      eyebrow: "关于我们",
      heroPrimaryCta: "查看主体说明",
      heroSecondaryCta: "联系我们",
      brandIntroTitle: "品牌介绍",
      brandPositioningTitle: "品牌定位",
      brandImageTitle: "品牌形象展示",
      companyBackgroundTitle: "企业背景介绍",
      entityStatementTitle: "公司主体说明",
      contactTitle: "联系我们",
      contactBody: "页面仅展示管理员确认的公开邮箱、微信与 QQ 联系方式，不提供假表单或未确认渠道。",
      emailLabel: "对外邮箱",
      supportChannelsTitle: "客服渠道",
      offlineInfoTitle: "线下联系信息",
      offlineInfoPending: "线下地址、电话与办公接待信息待管理员确认。",
      supportStatusLabel: "状态",
      contactReturnLabel: "返回关于我们",
    },
    "en-US": {
      eyebrow: "About",
      heroPrimaryCta: "View Entity Statement",
      heroSecondaryCta: "Contact Us",
      brandIntroTitle: "Brand Introduction",
      brandPositioningTitle: "Brand Positioning",
      brandImageTitle: "Brand Image",
      companyBackgroundTitle: "Company Background",
      entityStatementTitle: "Company Entity Statement",
      contactTitle: "Contact Us",
      contactBody:
        "This page only shows administrator-confirmed public email, WeChat and QQ contact details, with no fake form or unconfirmed channel.",
      emailLabel: "Public Email",
      supportChannelsTitle: "Support Channels",
      offlineInfoTitle: "Offline Contact Information",
      offlineInfoPending:
        "Offline address, phone number and office reception information are pending administrator confirmation.",
      supportStatusLabel: "Status",
      contactReturnLabel: "Back to About",
    },
    "ru-RU": {
      eyebrow: "О нас",
      heroPrimaryCta: "Смотреть субъектное описание",
      heroSecondaryCta: "Связаться с нами",
      brandIntroTitle: "Описание бренда",
      brandPositioningTitle: "Позиционирование бренда",
      brandImageTitle: "Образ бренда",
      companyBackgroundTitle: "История компании",
      entityStatementTitle: "Описание юридического субъекта",
      contactTitle: "Связаться с нами",
      contactBody:
        "На странице показаны только подтвержденные администратором публичная почта, WeChat и QQ, без фиктивных форм и неподтвержденных каналов.",
      emailLabel: "Публичная почта",
      supportChannelsTitle: "Каналы поддержки",
      offlineInfoTitle: "Офлайн-контактная информация",
      offlineInfoPending:
        "Офлайн-адрес, телефон и информация о приеме в офисе ожидают подтверждения администратора.",
      supportStatusLabel: "Статус",
      contactReturnLabel: "Вернуться к странице о компании",
    },
  };

  return labels[locale];
}

function getNewsPageLabels(locale: Locale): NewsPageLabels {
  const labels: Record<Locale, NewsPageLabels> = {
    "zh-CN": {
      eyebrow: "新闻资讯",
      heroTitle: "新闻资讯",
      heroIntro: "集中呈现公司动态、产品更新、行业资讯与技术分享，帮助访客了解蜜獾软件的业务进展和自动化实践边界。",
      heroPrimaryCta: "查看资讯列表",
      heroSecondaryCta: "咨询联系",
      articleCountLabel: "条资讯",
      categoryCountLabel: "个分类",
      categoriesTitle: "内容分类",
      listTitle: "资讯列表",
      coverSlotLabel: "封面位结构预留",
      coverPending: "授权封面素材待确认",
      detailStatusLabel: "详情页",
      detailPending: "查看详情",
      detailTemplateTitle: "文章正文",
      contactTitle: "咨询新闻与合作信息",
      contactBody: "如需了解产品动态、企业活动或技术分享，请通过关于我们页面的联系锚点、页脚邮箱或全局客服浮层联系。",
      contactPrimary: "前往联系锚点",
      contactSecondary: "返回资讯列表",
    },
    "en-US": {
      eyebrow: "News",
      heroTitle: "News",
      heroIntro:
        "A static index for company news, product updates, industry notes and technical sharing, helping visitors review Honey Badger's business progress and automation practice boundaries.",
      heroPrimaryCta: "View Articles",
      heroSecondaryCta: "Contact Us",
      articleCountLabel: "articles",
      categoryCountLabel: "categories",
      categoriesTitle: "Content Categories",
      listTitle: "Article List",
      coverSlotLabel: "Reserved cover slot",
      coverPending: "Authorized cover asset pending confirmation",
      detailStatusLabel: "Detail Page",
      detailPending: "View Details",
      detailTemplateTitle: "Article Body",
      contactTitle: "Consult News and Cooperation Information",
      contactBody:
        "For product updates, company activities or technical sharing, use the About contact anchor, footer email or global support panel.",
      contactPrimary: "Go to Contact Anchor",
      contactSecondary: "Back to Article List",
    },
    "ru-RU": {
      eyebrow: "Новости",
      heroTitle: "Новости",
      heroIntro:
        "Статический указатель новостей компании, обновлений продуктов, отраслевых заметок и технических материалов о прогрессе Honey Badger и границах автоматизационной практики.",
      heroPrimaryCta: "Смотреть список",
      heroSecondaryCta: "Связаться",
      articleCountLabel: "материалов",
      categoryCountLabel: "категории",
      categoriesTitle: "Категории контента",
      listTitle: "Список материалов",
      coverSlotLabel: "Зарезервированный блок обложки",
      coverPending: "Авторизованный материал обложки ожидает подтверждения",
      detailStatusLabel: "Страница материала",
      detailPending: "Смотреть детали",
      detailTemplateTitle: "Текст материала",
      contactTitle: "Консультация по новостям и сотрудничеству",
      contactBody:
        "Для обновлений продуктов, мероприятий компании или технических материалов используйте контактный якорь на странице о компании, почту в подвале или глобальную панель поддержки.",
      contactPrimary: "К контактному якорю",
      contactSecondary: "Назад к списку",
    },
  };

  return labels[locale];
}

function getCareersPageLabels(locale: Locale): CareersPageLabels {
  const labels: Record<Locale, CareersPageLabels> = {
    "zh-CN": {
      eyebrow: "人才招聘",
      heroTitle: "加入蜜獾，一起做有价值的事",
      heroPrimaryCta: "查看岗位",
      heroSecondaryCta: "投递与联系",
      roleCountLabel: "个开放岗位",
      brandTitle: "招聘品牌说明",
      brandIntroTitle: "团队方向",
      relationTitle: "公司定位",
      jobsTitle: "岗位列表",
      jobsIntro: "以下岗位来自内容矩阵，地点与类型仍按正式招聘配置占位展示。",
      locationLabel: "工作地点",
      jobTypeLabel: "岗位类型",
      detailsSummaryLabel: "查看岗位详情",
      responsibilitiesTitle: "岗位职责",
      requirementsTitle: "任职要求",
      applyMethodTitle: "投递方式",
      processTitle: "投递流程",
      processIntro: "流程文本来自岗位内容配置，不提供假表单；投递邮箱使用已确认公开邮箱。",
      emailTitle: "投递邮箱",
      contactTitle: "投递与联系",
      contactBody: "请通过已确认公开邮箱投递简历，也可通过关于我们联系锚点或全局客服浮层联系。",
      contactPrimary: "前往联系锚点",
      contactSecondary: "返回岗位列表",
      supplementalTitle: "补充内容预留",
      supplementalBody: "办公环境、团队文化和人才发展内容尚无正式数据。",
      supplementalPending: "结构预留，待管理员确认后补充。",
    },
    "en-US": {
      eyebrow: "Careers",
      heroTitle: "Join Honey Badger, Do Something Valuable Together",
      heroPrimaryCta: "View Roles",
      heroSecondaryCta: "Apply and Contact",
      roleCountLabel: "open roles",
      brandTitle: "Recruiting Brand",
      brandIntroTitle: "Team Direction",
      relationTitle: "Company Positioning",
      jobsTitle: "Role List",
      jobsIntro:
        "The roles below come from the content matrix. Location and job type remain pending formal recruiting configuration.",
      locationLabel: "Location",
      jobTypeLabel: "Job Type",
      detailsSummaryLabel: "View Role Details",
      responsibilitiesTitle: "Responsibilities",
      requirementsTitle: "Requirements",
      applyMethodTitle: "Application Method",
      processTitle: "Application Process",
      processIntro:
        "The process text comes from role content configuration, with no fake form; applications use the confirmed public email.",
      emailTitle: "Application Email",
      contactTitle: "Apply and Contact",
      contactBody:
        "Send resumes through the confirmed public email, or use the About contact anchor and global support panel.",
      contactPrimary: "Go to Contact Anchor",
      contactSecondary: "Back to Role List",
      supplementalTitle: "Supplemental Content Reserved",
      supplementalBody: "Office environment, team culture and talent development content have no formal data yet.",
      supplementalPending: "Structured slot reserved pending administrator confirmation.",
    },
    "ru-RU": {
      eyebrow: "Карьера",
      heroTitle: "Присоединяйтесь к Honey Badger, делайте ценные вещи вместе",
      heroPrimaryCta: "Смотреть роли",
      heroSecondaryCta: "Отклик и контакт",
      roleCountLabel: "открытые роли",
      brandTitle: "Рекрутинговый бренд",
      brandIntroTitle: "Направление команды",
      relationTitle: "Позиционирование компании",
      jobsTitle: "Список ролей",
      jobsIntro:
        "Роли ниже взяты из матрицы контента. Локация и тип занятости остаются в статусе ожидания официальной конфигурации найма.",
      locationLabel: "Локация",
      jobTypeLabel: "Тип роли",
      detailsSummaryLabel: "Смотреть детали роли",
      responsibilitiesTitle: "Обязанности",
      requirementsTitle: "Требования",
      applyMethodTitle: "Способ отклика",
      processTitle: "Процесс отклика",
      processIntro:
        "Текст процесса взят из конфигурации ролей, без фиктивной формы; отклики идут на подтвержденную публичную почту.",
      emailTitle: "Почта для отклика",
      contactTitle: "Отклик и контакт",
      contactBody:
        "Отправляйте резюме на подтвержденную публичную почту или используйте контактный якорь страницы о компании и глобальную панель поддержки.",
      contactPrimary: "К контактному якорю",
      contactSecondary: "Назад к ролям",
      supplementalTitle: "Дополнительный контент зарезервирован",
      supplementalBody: "Офисная среда, культура команды и развитие талантов пока не имеют официальных данных.",
      supplementalPending: "Структурный блок зарезервирован до подтверждения администратора.",
    },
  };

  return labels[locale];
}
