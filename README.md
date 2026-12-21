# One80Rx Agents

Read-only public information API and remote [MCP](https://modelcontextprotocol.io) server for One80Rx. It is meant to be deployed on Vercel at `agents.one80rx.com`.

The main site `one80rx.com` is run separately. This project does not change that site. It repeats only public facts: what a medication is, how a request is reviewed, verbatim questions from the public pages, and links to One80Rx Learn. A licensed provider decides whether any treatment is appropriate.

It does not collect personal health information, store answers, or take payment.

## Local development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

The app listens on [http://127.0.0.1:4317](http://127.0.0.1:4317).

```bash
npm test
npm run check:freshness
```

`check:freshness` requests every `one80rx.com` and `learn.one80rx.com` URL stored in `data/` and compares the visible text with `data/source-fingerprints.json`.

## HTTP API

Base path: `/api/v1`

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/treatments` | List treatments |
| GET | `/api/v1/treatments/{slug}` | One treatment |
| GET | `/api/v1/how-it-works` | Assessment, provider review, pharmacy fulfillment |
| GET | `/api/v1/faqs` | Questions copied from the public sites, each with a source URL |
| GET | `/api/v1/resources` | One80Rx Learn guides |
| GET | `/api/v1/prescreen?age=34&state=FL` | Age and a two-letter state code only |
| GET | `/api/v1/intake-link` | `https://one80rx.com/eligibility` |
| GET | `/api/v1/intake-link?protocol=semaglutide` | Same URL with a verified protocol |

The OpenAPI 3.1 document is at `/openapi.json`. Its server URL is `https://agents.one80rx.com`.

Prescreen accepts `age` (whole number) and `state` (a two-letter USPS code). It does not accept symptoms or other free text. Under 18, the public terms say the platform is not available. At 18 or older, each of the 50 states returns `available`. DC and the US territories (AS, GU, MP, PR, VI) return `complete intake to confirm availability`. The state list is in `data/states.json`. Source: confirmed by One80Rx owner, Nov 27, 2026.

`protocol` is added only for `semaglutide`, `tirzepatide`, `glp-1-microdose`, and `trt_glp1_oral`. Anything else is rejected and is not appended to the URL.

GET responses send `Access-Control-Allow-Origin: *`. Data responses are cacheable. Prescreen responses are `private, no-store`. Each IP is limited to 60 requests a minute per server instance. The limit is in memory, so on Vercel it applies per instance, not across the whole project. Logs are one JSON line per request with method, path, status, and duration. They do not include query strings.

## MCP

Streamable HTTP endpoint: `/mcp`

Tools: `list_treatments`, `get_treatment`, `how_it_works`, `get_faqs`, `list_resources`, `eligibility_prescreen`, `get_intake_link`.

Each tool is marked read-only. Inputs are validated with Zod. There is no free-text field.

The server uses [`mcp-handler`](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel) 2 and `@modelcontextprotocol/server` 2. That package serves the 2026-07-28 protocol and stateless Streamable HTTP for 2025 clients. It does not serve the retired HTTP+SSE transport.

### MCP Inspector

With `npm run dev` running:

```bash
npx @modelcontextprotocol/inspector@latest --server-url http://127.0.0.1:4317/mcp --transport http
```

Or without the browser UI:

```bash
npx @modelcontextprotocol/inspector@latest --cli http://127.0.0.1:4317/mcp --transport http --method tools/list
```

`npm run test:mcp` connects with the TypeScript client, lists the tools, and calls each one. Set `MCP_ORIGIN` if the server is not on port 4317.

### Claude and ChatGPT

After deploy, give the host `https://agents.one80rx.com/mcp`. No token is required.

- Claude: Connectors, then add a custom connector. Team and Enterprise plans need an owner to add it.
- ChatGPT: add a custom MCP server, leave authentication off, and use the same URL.
- Cursor: add the URL under MCP servers.

```json
{
  "mcpServers": {
    "one80rx": {
      "url": "https://agents.one80rx.com/mcp"
    }
  }
}
```

## Discovery

| URL | What it is |
| --- | --- |
| `/llms.txt` | Agent-oriented index for this host |
| `/llms-full.txt` | Expanded index generated from the treatment, FAQ, resource, and tool data |
| `/robots.txt` | Allows general and AI crawlers and points at the sitemap |
| `/sitemap.xml` | Public canonical URLs on this host |
| `/.well-known/ai-catalog.json` | AI Catalog pointing at the server card |
| `/.well-known/agent-card.json` | A2A Agent Card for the read-only treatment discovery API and MCP server |
| `/.well-known/mcp/server-card.json` | MCP Server Card at the well-known discovery path |
| `/mcp/server-card` | MCP server card |

The card location follows the server-card discovery note: append `/server-card` to the Streamable HTTP URL. The catalog identifier is `urn:air:one80rx.com:mcp:treatments`. A `.well-known` file is used for the catalog, not for the card. OAuth metadata is not published because this server does not require a token.

`server.json` in the repo root is the document for the official MCP Registry. The name `com.one80rx/treatments` is the reverse-DNS namespace for `one80rx.com`.

As of 28 November 2026, the server-card schema source requires `$schema` to be `https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json`. That URL returned 404 when this project was built. The registry schema at `https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json` did return 200.

## Deploy on Vercel

1. Import this project in Vercel. Framework preset: Next.js. Node.js 22.
2. Do not add `one80rx.com` or `www.one80rx.com` to the project.
3. In the project, open Settings, then Domains, and add only `agents.one80rx.com`.
4. Vercel shows a CNAME target for that domain. Copy that target. Current Vercel docs say each project has its own target, for example `d1d4fc829fe7bc7c.vercel-dns-017.com`, and that a target copied from another project can be marked invalid. See the Vercel page "Adding a custom domain".
5. At the DNS host for `one80rx.com`, add the record below. Do not change the apex address, nameservers, mail records, or any record the main site already uses.

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `agents` | The target shown on this project's Vercel domain card |

Some DNS panels want the full name `agents.one80rx.com`. Use whichever form the panel uses for other subdomains. Remove any older A, AAAA, or CNAME record on `agents` before adding this one.

If Vercel asks you to prove control of the subdomain, it shows a TXT record at `_vercel.one80rx.com`. Add that TXT as its own record. Do not delete TXT records that are already there. The value is created when the domain is added, so it cannot be written down in advance.

Do not move the domain's nameservers to Vercel. That would take over DNS for the main site.

## Publish to the MCP Registry

Publishing uses DNS authentication so the server name can be `com.one80rx/treatments`. The proof is a TXT record on the apex `one80rx.com`. It does not require a file on the main website. Add it beside existing TXT records. Do not replace mail or site-verification records.

Install `mcp-publisher` from the registry repository at `https://github.com/modelcontextprotocol/registry`. The steps below are the Ed25519 flow from the registry authentication docs. `key.pem` is gitignored. Do not commit it.

```bash
MY_DOMAIN="one80rx.com"
openssl genpkey -algorithm Ed25519 -out key.pem
PUBLIC_KEY="$(openssl pkey -in key.pem -pubout -outform DER | tail -c 32 | base64)"
echo "${MY_DOMAIN}. IN TXT \"v=MCPv1; k=ed25519; p=${PUBLIC_KEY}\""
```

Add that TXT at the apex (`@` or `one80rx.com`), not at `_mcp-auth` or `_mcp-registry`. After it resolves:

```bash
dig TXT one80rx.com +short
PRIVATE_KEY="$(openssl pkey -in key.pem -noout -text | grep -A3 "priv:" | tail -n +2 | tr -d ' :\n')"
mcp-publisher login dns --domain one80rx.com --private-key "${PRIVATE_KEY}"
mcp-publisher publish
```

Run `publish` from this directory so it reads `server.json`. Do this only after `https://agents.one80rx.com/mcp` is live. The registry is in preview and can change.

If you rotate the key, remove the previous `v=MCPv1` TXT. A stale record is tried and can make login fail.

## Update the data

Content lives in `data/`.

- `treatments.json` — programs with a public page. Write what the medication is and how the request works. State that a licensed provider decides. Do not add outcome claims, brand names, or amounts charged.
- `how-it-works.json` — the three-step process and the platform description from the public footer.
- `protocols.json` — intake query values that were verified on the live site.
- `resources.json` — guides listed at `https://learn.one80rx.com/llms.txt`.
- `faqs.json` — program questions copied from the treatment pages, plus FAQPage JSON-LD from the Learn guides.

To refresh Learn FAQs from the current guides:

```bash
npm run refresh:faqs
```

That script drops a question if the text matches the denylist in `scripts/refresh-learn-faqs.mjs`. Then re-check the pages:

```bash
node scripts/check-freshness.mjs --write
npm test
```

Commit the updated JSON and fingerprints together. A weekly GitHub Action (`.github/workflows/data-freshness.yml`) runs the check without `--write` and fails if a source page 404s or its visible text changes.

## What was verified, and what was not

Checked on 28 November 2026 by fetching the live pages:

- Treatment and peptide URLs in `data/` returned HTTP 200, including the semaglutide, tirzepatide, GLP-1 microdose, peptides, sermorelin, NAD+, and PT-141 pages.
- Learn guide URLs from `https://learn.one80rx.com/llms.txt` returned HTTP 200. FAQ answers with FAQPage JSON-LD were copied verbatim.
- `https://one80rx.com/llms.txt` returned 404. There is no llms file on the main site.
- The eligibility URL returned HTTP 200 for `semaglutide`, `tirzepatide`, `glp-1-microdose`, and `trt_glp1_oral`. The first three are homepage links and are in the site's client allowlist. `trt_glp1_oral` is the peptides-page link and a product key in the intake payload. An unknown protocol string also returned HTTP 200, because the intake page is a web app, so status code alone was not treated as proof. The intake UI was not clicked through in a browser, so preselection of a protocol inside the form was not confirmed.
- The One80Rx owner confirmed on Nov 27, 2026 that One80Rx operates in all 50 US states. That confirmation is the source for the prescreen. DC and US territories still return complete intake to confirm availability. The public pages themselves still do not print the 50-state list.
- The GLP-1 Microdose and GLP-1 Oral pages do not name a single active ingredient. This API does not guess one.
- No public BPC-157 treatment page was found. The Learn guide is included as education only.
- The treatment-page FAQ says One80Rx is HIPAA compliant. The HIPAA notice says One80Rx LLC is not technically a covered entity and has elected to substantially comply. Both are included, with sources.
- Two treatment-page questions were left out because they discuss charges or cancellation billing.
- The uploaded planning files named in the task were not on disk. The API follows the requested surface and the pages that were fetched.
- The server-card JSON Schema URL required by the extension source was not published at the static host (HTTP 404).
- The CNAME target and any `_vercel` TXT value are assigned by Vercel when the domain is added. They are not known until then.
