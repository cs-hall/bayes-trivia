import assert from "node:assert/strict";
import { test } from "node:test";
import { fetchJson, FetchRequestError } from "../content/fetch";

async function codeFor(thrown: unknown): Promise<string | undefined> {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw thrown;
  }) as unknown as typeof fetch;
  try {
    await fetchJson("https://wikimedia.org/x", { timeoutMs: 1_000 });
    assert.fail("expected an error");
  } catch (error) {
    assert.ok(error instanceof FetchRequestError);
    return error.code;
  } finally {
    globalThis.fetch = realFetch;
  }
}

test("a dropped connection keeps its system code, so it's retried", async () => {
  // What Bun throws when DNS fails: a TypeError carrying code ENOTFOUND.
  const dns = Object.assign(
    new TypeError("getaddrinfo ENOTFOUND wikimedia.org"),
    {
      code: "ENOTFOUND",
    },
  );
  assert.equal(await codeFor(dns), "ENOTFOUND");
  // A bare TypeError still reads as a generic network error.
  assert.equal(await codeFor(new TypeError("fetch failed")), "ERR_NETWORK");
});
