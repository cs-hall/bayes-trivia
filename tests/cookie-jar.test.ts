import assert from "node:assert/strict";
import { test } from "node:test";
import { CookieJar } from "../content/cookie-jar";
import { isWikimediaApiHost } from "../content/wikimedia-auth";

test("cookie jar: sends cookies back to the host that set them", () => {
  const jar = new CookieJar(() => 0);
  const added = jar.store("https://meta.wikimedia.org/w/api.php", [
    "sessionJwt=abc; Path=/; Secure; HttpOnly",
    "other=1",
  ]);
  assert.deepEqual(added, ["sessionJwt", "other"]);
  assert.equal(
    jar.header("https://meta.wikimedia.org/w/api.php?x=1"),
    "sessionJwt=abc; other=1",
  );
  // Not to another host, nor over plain http for a Secure cookie.
  assert.equal(jar.header("https://en.wikipedia.org/w/api.php"), null);
  assert.equal(jar.header("http://meta.wikimedia.org/w/api.php"), "other=1");
});

test("cookie jar: Domain covers subdomains; foreign domains are refused", () => {
  const jar = new CookieJar(() => 0);
  jar.store("https://en.wikipedia.org/w/api.php", [
    "a=1; Domain=.wikipedia.org; Path=/",
    "b=2; Domain=wikidata.org; Path=/",
  ]);
  assert.equal(jar.header("https://de.wikipedia.org/wiki/X"), "a=1");
  assert.equal(jar.header("https://www.wikidata.org/w/api.php"), null);
});

test("cookie jar: replaces, expires and deletes cookies", () => {
  let now = 1_000_000;
  const jar = new CookieJar(() => now);
  const url = "https://wikimedia.org/api/rest_v1/metrics";
  jar.store(url, ["t=1; Path=/; Max-Age=60"]);
  assert.deepEqual(jar.store(url, ["t=2; Path=/; Max-Age=60"]), []);
  assert.equal(jar.header(url), "t=2");
  now += 61_000;
  assert.equal(jar.header(url), null);
  jar.store(url, ["u=1; Path=/"]);
  jar.store(url, ["u=; Path=/; Max-Age=0"]);
  assert.equal(jar.size, 0);
});

test("cookie jar: path scoping", () => {
  const jar = new CookieJar(() => 0);
  jar.store("https://en.wikipedia.org/api/rest_v1/page", ["p=1; Path=/api"]);
  assert.equal(jar.header("https://en.wikipedia.org/api/rest_v1/x"), "p=1");
  assert.equal(jar.header("https://en.wikipedia.org/apiary"), null);
  assert.equal(jar.header("https://en.wikipedia.org/w/api.php"), null);
});

test("token goes to Wikimedia APIs only, not the SPARQL service", () => {
  assert.ok(isWikimediaApiHost("en.wikipedia.org"));
  assert.ok(isWikimediaApiHost("www.wikidata.org"));
  assert.ok(isWikimediaApiHost("wikimedia.org"));
  assert.ok(isWikimediaApiHost("commons.wikimedia.org"));
  assert.ok(!isWikimediaApiHost("query.wikidata.org"));
  assert.ok(!isWikimediaApiHost("example.org"));
  assert.ok(!isWikimediaApiHost("notwikipedia.org"));
});

test("with a token: Bearer header, then the cookies it was given", async () => {
  const { storeWikimediaCookies, wikimediaAuthHeaders, wikimediaCookies } =
    await import("../content/wikimedia-auth");
  const url = "https://www.wikidata.org/w/api.php";
  process.env.WIKIMEDIA_ACCESS_TOKEN = "test-token";
  try {
    assert.deepEqual(wikimediaAuthHeaders(url), {
      Authorization: "Bearer test-token",
    });
    const response = new Headers();
    response.append("Set-Cookie", "jwt=xyz; Path=/; Secure");
    storeWikimediaCookies(url, response);
    assert.deepEqual(wikimediaAuthHeaders(url), {
      Authorization: "Bearer test-token",
      Cookie: "jwt=xyz",
    });
    assert.ok(wikimediaCookies.size >= 1);
    // Never to the SPARQL service or other sites.
    assert.deepEqual(wikimediaAuthHeaders("https://query.wikidata.org/x"), {});
  } finally {
    delete process.env.WIKIMEDIA_ACCESS_TOKEN;
  }
  // Without a token: no headers, as before.
  assert.deepEqual(wikimediaAuthHeaders(url), {});
});
