import type { APIRoute } from "astro";
import { getNewsSlugs, getPageSeo, getProductSlugs } from "../lib/content";
import {
  getNewsDetailPath,
  getProductDetailPath,
  locales,
  pageKeys,
  type Locale,
  type PageKey,
} from "../lib/i18n";

const fallbackSiteUrl = "https://www.honeybadgersoft.com/";

interface SitemapAlternate {
  hreflang: Locale | "x-default";
  href: string;
}

interface SitemapEntry {
  loc: string;
  alternates: SitemapAlternate[];
}

export const GET: APIRoute = ({ site }) => {
  const origin = getSiteOrigin(site);
  const pageEntries = pageKeys.flatMap((pageKey) =>
    locales.map((locale) => getSitemapEntry(pageKey, locale, origin)),
  );
  const productEntries = getProductSlugs().flatMap((slug) =>
    locales.map((locale) => getProductSitemapEntry(slug, locale, origin)),
  );
  const newsEntries = getNewsSlugs().flatMap((slug) =>
    locales.map((locale) => getNewsSitemapEntry(slug, locale, origin)),
  );
  const entries = [...pageEntries, ...productEntries, ...newsEntries];

  return new Response(renderSitemap(entries), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
};

function getSitemapEntry(pageKey: PageKey, locale: Locale, origin: string): SitemapEntry {
  const seo = getPageSeo(pageKey, locale);
  const localeAlternates = locales.map<SitemapAlternate>((alternateLocale) => ({
    hreflang: alternateLocale,
    href: toAbsoluteUrl(seo.alternates[alternateLocale], origin),
  }));

  return {
    loc: toAbsoluteUrl(seo.canonicalPath, origin),
    alternates: [
      ...localeAlternates,
      {
        hreflang: "x-default",
        href: toAbsoluteUrl(seo.alternates["zh-CN"], origin),
      },
    ],
  };
}

function getProductSitemapEntry(slug: string, locale: Locale, origin: string): SitemapEntry {
  const localeAlternates = locales.map<SitemapAlternate>((alternateLocale) => ({
    hreflang: alternateLocale,
    href: toAbsoluteUrl(getProductDetailPath(slug, alternateLocale), origin),
  }));

  return {
    loc: toAbsoluteUrl(getProductDetailPath(slug, locale), origin),
    alternates: [
      ...localeAlternates,
      {
        hreflang: "x-default",
        href: toAbsoluteUrl(getProductDetailPath(slug, "zh-CN"), origin),
      },
    ],
  };
}

function getNewsSitemapEntry(slug: string, locale: Locale, origin: string): SitemapEntry {
  const localeAlternates = locales.map<SitemapAlternate>((alternateLocale) => ({
    hreflang: alternateLocale,
    href: toAbsoluteUrl(getNewsDetailPath(slug, alternateLocale), origin),
  }));

  return {
    loc: toAbsoluteUrl(getNewsDetailPath(slug, locale), origin),
    alternates: [
      ...localeAlternates,
      {
        hreflang: "x-default",
        href: toAbsoluteUrl(getNewsDetailPath(slug, "zh-CN"), origin),
      },
    ],
  };
}

function getSiteOrigin(site: URL | undefined): string {
  const siteUrl = new URL(site?.toString() ?? fallbackSiteUrl);
  return siteUrl.origin;
}

function toAbsoluteUrl(path: string, origin: string): string {
  return new URL(path, `${origin}/`).toString();
}

function renderSitemap(entries: SitemapEntry[]): string {
  const urls = entries.map(renderSitemapEntry).join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urls,
    "</urlset>",
    "",
  ].join("\n");
}

function renderSitemapEntry(entry: SitemapEntry): string {
  const alternates = entry.alternates
    .map(
      (alternate) =>
        `    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(
          alternate.href,
        )}" />`,
    )
    .join("\n");

  return [
    "  <url>",
    `    <loc>${escapeXml(entry.loc)}</loc>`,
    alternates,
    "  </url>",
  ].join("\n");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
