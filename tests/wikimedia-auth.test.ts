import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isWikimediaApiHost,
  storeWikimediaCookies,
  wikimediaAuthHeaders,
} from "../content/wikimedia-auth";

test("token goes to Wikimedia APIs only, not the SPARQL service", () => {
  assert.ok(isWikimediaApiHost("en.wikipedia.org"));
  assert.ok(isWikimediaApiHost("www.wikidata.org"));
  assert.ok(isWikimediaApiHost("wikimedia.org"));
  assert.ok(!isWikimediaApiHost("query.wikidata.org"));
  assert.ok(!isWikimediaApiHost("notwikipedia.org"));
});

test("with a token: Bearer header, then the cookies that host set", () => {
  const url = "https://www.wikidata.org/w/api.php";
  assert.deepEqual(wikimediaAuthHeaders(url), {});
  process.env.WIKIMEDIA_ACCESS_TOKEN = "t";
  try {
    assert.deepEqual(wikimediaAuthHeaders(url), { Authorization: "Bearer t" });
    const response = new Headers();
    response.append("Set-Cookie", "jwt=xyz; Path=/; Secure; HttpOnly");
    storeWikimediaCookies(url, response);
    assert.deepEqual(wikimediaAuthHeaders(url), {
      Authorization: "Bearer t",
      Cookie: "jwt=xyz",
    });
    // Not to other hosts; deleted with Max-Age=0.
    assert.equal(
      wikimediaAuthHeaders("https://en.wikipedia.org/").Cookie,
      undefined,
    );
    const removal = new Headers();
    removal.append("Set-Cookie", "jwt=; Max-Age=0");
    storeWikimediaCookies(url, removal);
    assert.equal(wikimediaAuthHeaders(url).Cookie, undefined);
    assert.deepEqual(wikimediaAuthHeaders("https://query.wikidata.org/x"), {});
  } finally {
    delete process.env.WIKIMEDIA_ACCESS_TOKEN;
  }
});
