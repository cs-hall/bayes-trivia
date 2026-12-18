/**
 * A small in-memory cookie jar for the content scripts.
 *
 * When a request carries a Wikimedia access token, the wiki answers with a
 * short-lived signed cookie (a JWT). Wikimedia's edge servers check that
 * cookie, not the token, to decide which rate limit a request gets, so a
 * client that doesn't send it back is treated as anonymous. This keeps the
 * cookies a run receives and sends them back to the hosts they belong to.
 * Nothing is written to disk.
 */

type StoredCookie = {
  /** Host the cookie came from, or the domain it was set for. */
  domain: string;
  /** Unix ms; null for a session cookie (kept for the whole run). */
  expiresAt: number | null;
  /** Set with a Domain attribute: also sent to subdomains. */
  includeSubdomains: boolean;
  name: string;
  path: string;
  secure: boolean;
  value: string;
};

function domainMatches(host: string, cookie: StoredCookie): boolean {
  if (host === cookie.domain) return true;
  return cookie.includeSubdomains && host.endsWith(`.${cookie.domain}`);
}

function pathMatches(requestPath: string, cookiePath: string): boolean {
  if (requestPath === cookiePath) return true;
  if (!requestPath.startsWith(cookiePath)) return false;
  return cookiePath.endsWith("/") || requestPath[cookiePath.length] === "/";
}

/** The default path of a cookie set without one: the request's directory. */
function defaultPath(requestPath: string): string {
  const lastSlash = requestPath.lastIndexOf("/");
  return lastSlash <= 0 ? "/" : requestPath.slice(0, lastSlash);
}

export class CookieJar {
  private readonly cookies = new Map<string, StoredCookie>();

  constructor(private readonly now: () => number = Date.now) {}

  /**
   * Store the cookies from one response's Set-Cookie headers. Returns the
   * names of the cookies that were new to this jar.
   */
  store(requestUrl: string, setCookieHeaders: readonly string[]): string[] {
    const url = new URL(requestUrl);
    const host = url.hostname.toLowerCase();
    const added: string[] = [];

    for (const header of setCookieHeaders) {
      const [pair, ...attributes] = header.split(";");
      const separator = pair.indexOf("=");
      if (separator <= 0) continue;
      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();

      let domain = host;
      let includeSubdomains = false;
      let path = defaultPath(url.pathname);
      let expiresAt: number | null = null;
      let maxAgeSeen = false;
      let secure = false;

      for (const attribute of attributes) {
        const equals = attribute.indexOf("=");
        const key = (equals < 0 ? attribute : attribute.slice(0, equals))
          .trim()
          .toLowerCase();
        const attributeValue =
          equals < 0 ? "" : attribute.slice(equals + 1).trim();

        if (key === "domain" && attributeValue) {
          const cookieDomain = attributeValue.replace(/^\./u, "").toLowerCase();
          // A site can only set cookies for itself or a parent domain.
          if (host !== cookieDomain && !host.endsWith(`.${cookieDomain}`)) {
            domain = "";
            break;
          }
          domain = cookieDomain;
          includeSubdomains = true;
        } else if (key === "path" && attributeValue.startsWith("/")) {
          path = attributeValue;
        } else if (key === "max-age") {
          const seconds = Number(attributeValue);
          if (Number.isFinite(seconds)) {
            expiresAt = this.now() + seconds * 1_000;
            maxAgeSeen = true;
          }
        } else if (key === "expires" && !maxAgeSeen) {
          const time = Date.parse(attributeValue);
          if (!Number.isNaN(time)) expiresAt = time;
        } else if (key === "secure") {
          secure = true;
        }
      }
      if (!domain) continue;

      const id = `${domain};${path};${name}`;
      if (expiresAt !== null && expiresAt <= this.now()) {
        this.cookies.delete(id);
        continue;
      }
      if (!this.cookies.has(id)) added.push(name);
      this.cookies.set(id, {
        domain,
        expiresAt,
        includeSubdomains,
        name,
        path,
        secure,
        value,
      });
    }

    return added;
  }

  /** The Cookie header to send with a request to this URL, or null. */
  header(requestUrl: string): string | null {
    const url = new URL(requestUrl);
    const host = url.hostname.toLowerCase();
    const now = this.now();
    const pairs: string[] = [];

    for (const [id, cookie] of this.cookies) {
      if (cookie.expiresAt !== null && cookie.expiresAt <= now) {
        this.cookies.delete(id);
        continue;
      }
      if (cookie.secure && url.protocol !== "https:") continue;
      if (!domainMatches(host, cookie)) continue;
      if (!pathMatches(url.pathname, cookie.path)) continue;
      pairs.push(`${cookie.name}=${cookie.value}`);
    }

    return pairs.length > 0 ? pairs.join("; ") : null;
  }

  get size(): number {
    return this.cookies.size;
  }
}
