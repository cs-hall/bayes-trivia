/**
 * Checks the Wikimedia login in .env before a long build: who Wikimedia sees
 * you as, whether it sets the cookie the higher rate limits need, and that a
 * page-view request goes through. Makes four small requests.
 *
 *   bun run wikimedia:check
 */
import { getWikimediaUserAgent } from "../api-env";
import { fetchJson } from "../fetch";
import {
  ACCESS_TOKEN_ENV,
  getWikimediaAccessToken,
  wikimediaCookies,
} from "../wikimedia-auth";

type UserInfoResponse = {
  query?: {
    userinfo?: { anon?: string | boolean; id?: number; name?: string };
  };
};

const userAgent = getWikimediaUserAgent();
const headers = { "Api-User-Agent": userAgent, "User-Agent": userAgent };

async function whoAmI(): Promise<string | null> {
  const { data } = await fetchJson<UserInfoResponse>(
    "https://meta.wikimedia.org/w/api.php",
    {
      headers,
      searchParams: {
        action: "query",
        format: "json",
        formatversion: 2,
        meta: "userinfo",
      },
      timeoutMs: 30_000,
    },
  );
  const info = data.query?.userinfo;
  return info && !info.anon && info.id ? (info.name ?? null) : null;
}

if (!getWikimediaAccessToken()) {
  console.log(
    `No ${ACCESS_TOKEN_ENV} in .env: the build will run without logging in (lower rate limits).`,
  );
  process.exit(0);
}

const first = await whoAmI();
if (!first) {
  console.error(
    `Wikimedia sees these requests as anonymous: ${ACCESS_TOKEN_ENV} isn't being accepted.`,
  );
  process.exit(1);
}
console.log(`Logged in as ${first}.`);

const cookies = wikimediaCookies.size;
console.log(
  cookies > 0
    ? `Wikimedia set ${cookies} cookie(s); later requests send them back.`
    : "Wikimedia set no cookies. The token works, but the higher rate limits may not apply.",
);

// A second request, now with the cookies, should still be logged in.
const second = await whoAmI();
console.log(
  second
    ? "A second request, sending the cookies back, is also logged in."
    : "A second request came back anonymous: something is wrong with the cookies.",
);

const { status } = await fetchJson(
  "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/all-agents/Earth/monthly/2025010100/2025020100",
  { headers, timeoutMs: 30_000 },
);
console.log(`Page-view API answered with status ${status}.`);
process.exit(second ? 0 : 1);
