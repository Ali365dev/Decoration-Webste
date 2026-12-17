import { getEnv } from "@dec-walls/config";

const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/;

/**
 * The store's public address, without a trailing slash. Set NEXT_PUBLIC_STOREFRONT_URL to the real
 * domain; if it is missing or still local on Vercel, the project's production domain is used so
 * canonical links and the sitemap never point search engines at localhost.
 */
export function siteUrl(
  configured: string = getEnv().NEXT_PUBLIC_STOREFRONT_URL,
  vercelDomain: string | undefined = process.env.VERCEL_PROJECT_PRODUCTION_URL,
): string {
  const url = LOCAL.test(configured) && vercelDomain ? `https://${vercelDomain}` : configured;
  return url.replace(/\/+$/, "");
}

/** Full address for a path. Addresses that are already full are returned unchanged. */
export function absoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, `${siteUrl()}/`).toString();
}
