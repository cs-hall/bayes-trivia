# Content Tooling

Wikitrivia decks are generated from checked-in Wikidata Query Service results.

Each source query lives in `content/queries/<query-id>/` with:

- `query.ts`: typed card/deck metadata
- `query.rq`: the SPARQL query
- `rows.json`: the saved result snapshot

The deck tree is composed in `content/deck-tree.ts`.

## Commands

List query ids:

```bash
bun run sparql:list
```

Refresh one query snapshot:

```bash
bun run sparql:run -- --query films-release-year
```

Refresh all query snapshots:

```bash
bun run sparql:run
```

Build deck JSON from saved rows:

```bash
bun run decks:build
```

Scripts that contact Wikimedia APIs require a local `.env`. From the repo root:

```bash
cp .env.example .env
```

Fill in `WIKITRIVIA_CONTACT_EMAIL` before running API-backed commands. The user-agent name is derived from the GitHub `origin` remote, for example `tom-james-watson/wikitrivia`.

### Logging in (optional)

Wikimedia rate-limits API clients, with higher limits for logged-in ones. To log in, create a personal access token and put it in `.env` as `WIKIMEDIA_ACCESS_TOKEN`:

1. Sign in to Wikipedia, then open [Special:OAuthConsumerRegistration/propose/oauth2](https://meta.wikimedia.org/wiki/Special:OAuthConsumerRegistration/propose/oauth2) on Meta.
2. Tick **This consumer is for use only by ...** (an owner-only app: no review needed, usable only by you).
3. Grant the least it offers; the scripts only read public data.
4. Submit, and copy the access token it shows (it's shown once) into `.env`.

Check it before a long build:

```bash
bun run wikimedia:check
```

With a token, requests to Wikipedia, Wikidata, Commons and the page-view API carry it, and the cookie Wikimedia sets in reply (a short-lived signed login, which its edge servers check for the rate limit) is sent back for the rest of the run. Cookies are kept in memory only. Without a token, everything works as before. The SPARQL query service doesn't get the token.
