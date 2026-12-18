import { CookieJar } from "./cookie-jar";

/**
 * Optional login for Wikimedia APIs: a personal (owner-only) OAuth 2 access
 * token in `.env`. With it, requests get Wikimedia's higher rate limits for
 * identified clients; without it, everything works as before at the lower
 * anonymous limits.
 */
export const ACCESS_TOKEN_ENV = "WIKIMEDIA_ACCESS_TOKEN";

/** Cookies from Wikimedia sites, shared by every request in this run. */
export const wikimediaCookies = new CookieJar();

/**
 * Hosts that get the token and the cookies: Wikipedia, Wikidata, Commons and
 * the wikimedia.org REST APIs (page views). The SPARQL query service has its
 * own limits and doesn't take the token.
 */
export function isWikimediaApiHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "query.wikidata.org") return false;
  return ["wikipedia.org", "wikidata.org", "wikimedia.org"].some(
    (domain) => host === domain || host.endsWith(`.${domain}`),
  );
}

/** The access token from `.env`, or null if none is set. */
export function getWikimediaAccessToken(): string | null {
  const token = process.env[ACCESS_TOKEN_ENV]?.trim();
  if (!token || token.startsWith("your-")) return null;
  return token;
}

let announced = false;
const hostsWithCookies = new Set<string>();

/**
 * Headers to add to a request to `url`: the token and any cookies, if it's a
 * Wikimedia API host. Logs once that the token is in use.
 */
export function wikimediaAuthHeaders(url: string): Record<string, string> {
  const { hostname } = new URL(url);
  if (!isWikimediaApiHost(hostname)) return {};
  const token = getWikimediaAccessToken();
  if (!token) return {};

  if (!announced) {
    announced = true;
    console.log(`[auth] using ${ACCESS_TOKEN_ENV} for Wikimedia requests`);
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  const cookie = wikimediaCookies.header(url);
  if (cookie) headers.Cookie = cookie;
  return headers;
}

/** Keep the cookies a Wikimedia response sets (only when using a token). */
export function storeWikimediaCookies(url: string, headers: Headers): void {
  const { hostname } = new URL(url);
  if (!isWikimediaApiHost(hostname) || !getWikimediaAccessToken()) return;
  const setCookies = headers.getSetCookie();
  if (setCookies.length === 0) return;
  const added = wikimediaCookies.store(url, setCookies);
  if (added.length > 0 && !hostsWithCookies.has(hostname)) {
    hostsWithCookies.add(hostname);
    // Names only: the values are credentials.
    console.log(`[auth] ${hostname} set cookies: ${added.join(", ")}`);
  }
}
