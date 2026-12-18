/**
 * Optional login for Wikimedia APIs: a personal (owner-only) OAuth 2 access
 * token in `.env` as WIKIMEDIA_ACCESS_TOKEN, for higher rate limits.
 *
 * Wikimedia answers a request carrying the token with a short-lived signed
 * cookie, and its edge servers check that cookie (not the token) for the rate
 * limit, so the cookies each host sets are sent back to it for the rest of the
 * run. They're kept in memory only. Without a token nothing changes.
 */
export const ACCESS_TOKEN_ENV = "WIKIMEDIA_ACCESS_TOKEN";

/** Cookies by host, then name. */
const cookiesByHost = new Map<string, Map<string, string>>();

/** Wikipedia, Wikidata, Commons and wikimedia.org; not the SPARQL service. */
export function isWikimediaApiHost(host: string): boolean {
  return (
    host !== "query.wikidata.org" &&
    /(^|\.)(wikipedia|wikidata|wikimedia)\.org$/u.test(host)
  );
}

function accessToken(host: string): string | null {
  if (!isWikimediaApiHost(host)) return null;
  return process.env[ACCESS_TOKEN_ENV]?.trim() || null;
}

/** The token and any cookies to send with a request to `url`. */
export function wikimediaAuthHeaders(url: string): Record<string, string> {
  const host = new URL(url).hostname;
  const token = accessToken(host);
  if (!token) return {};
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  const cookies = cookiesByHost.get(host);
  if (cookies?.size) {
    headers.Cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join("; ");
  }
  return headers;
}

/** Keep the cookies a response sets (only when using a token). */
export function storeWikimediaCookies(url: string, headers: Headers): void {
  const host = new URL(url).hostname;
  if (!accessToken(host)) return;
  for (const setCookie of headers.getSetCookie()) {
    const [pair, ...attributes] = setCookie.split(";");
    const separator = pair.indexOf("=");
    if (separator <= 0) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    let cookies = cookiesByHost.get(host);
    if (!cookies) {
      cookies = new Map();
      cookiesByHost.set(host, cookies);
      // Names only: the values are credentials.
      console.log(`[auth] ${host} set cookie ${name}; sending it back`);
    }
    // Max-Age=0 (or empty value) is how a server deletes a cookie.
    const deleted =
      value === "" || attributes.some((a) => /^\s*max-age=0\s*$/iu.test(a));
    if (deleted) cookies.delete(name);
    else cookies.set(name, value);
  }
}
