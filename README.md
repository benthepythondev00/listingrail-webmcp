# Listingrail WebMCP Client-Side Agent Tools

Zero-dependency **W3C WebML CG WebMCP** client-side tool module for [Listingrail](https://listingrail.com/). It registers 8 JSON-Schema-validated real-estate tools directly on `document.modelContext.registerTool` (Chrome 156+ / W3C WebMCP Draft, with automatic fallback to `navigator.modelContext.registerTool` and `navigator.modelContext.provideContext`) and annotates signup and quote forms for human-in-the-loop declarative submission.

Browser AI agents visiting [listingrail.com](https://listingrail.com/)—or any page that loads `webmcp.js`—can query 24 property sources across 22 portals in 13 countries, read keyless sample listings and daily price-drop diffs, estimate plan costs, and run live searches without DOM scraping.

## Why WebMCP for Property Listings?

| Approach | Fragility | Setup in Browser | Token Overhead |
|---|---|---|---|
| DOM scraping / screenshots | High (breaks on layout changes) | None, but brittle | High |
| **Listingrail WebMCP (`webmcp.js`)** | Low (typed `inputSchema` + `outputSchema`) | Auto-registered on `listingrail.com` or 1 `<script>` tag | Low (clean normalized JSON, `raw` blobs stripped) |
| Remote Streamable HTTP MCP (`/mcp`) | Low | Configure `https://listingrail.com/mcp` in Claude/Cursor | Low |

## Registered Tools (8 Imperative + 2 Declarative Forms)

All 8 imperative tools declare `annotations.readOnlyHint: true`, `consequentialHint: false`, and `debugging: false`. Tools returning external property portal records set `untrustedContentHint: true` per Chrome's WebMCP security guidance.

| Tool | Auth / Cost | Backing Endpoint | What It Returns |
|---|---|---|---|
| `list_sources` | Keyless (0 credits) | `GET /v1/sources` | All 24 sources across 22 portals and 13 countries, filterable by `country`, `kind`, and `details_only`. |
| `get_demo_listings` | Keyless (0 credits) | `GET /v1/demo` | Catalog of keyless demo cities, or normalized sample listings for a `source` + `city`. |
| `get_feed_sample` | Keyless (0 credits) | `GET /feeds/samples/{source}.json` | Catalog of 12 B2B feed samples, or normalized rows plus direct CSV/JSON download links. |
| `get_daily_diff_sample` | Keyless (0 credits) | `GET /v1/feed-sample` | Latest 06:20 UTC Manchester daily change diff (`new`, `price_changed`, `removed`) on Rightmove and Zoopla. |
| `estimate_plan_and_pricing` | Keyless (0 credits) | Client-side calculator | Recommended plan, unit cost, 20% annual prepaid savings, 14-day guarantee, and canonical Stripe checkout links. |
| `search_listings` | API key (1 credit/row) | `POST /v1/listings/search` | Live sale/rent search across 24 sources (`minPrice`, `maxPrice`, `minBeds`, `limit` 1–50). 0 credits on empty or portal error. |
| `get_listing_details` | API key (1 credit) | `POST /v1/listings/details` | Full listing record by URL (`realtor`, `redfin-rentals`, `craigslist`). |
| `get_account_usage` | API key (0 credits) | `GET /v1/account` | Current plan, `credits_remaining`, usage this period, and pre-filled upgrade URLs. |

### Declarative HTML Form Tools (Human-in-the-Loop)

When `webmcp.js` loads on Listingrail pages, it annotates existing forms without `toolautosubmit`, keeping user confirmation in the loop:

- `request_free_api_key` (`form.key`): 250 free listings/month + 1 daily monitor, no card required.
- `request_custom_feed_quote` (`form.quote`): Managed Custom Feed ($1,500+/mo; AWS S3 Parquet, Snowflake, BigQuery, Postgres, or Webhook).

## Quick Start

### 1. Visit Listingrail directly in a WebMCP-enabled browser

Every page on [https://listingrail.com/](https://listingrail.com/) includes `<link rel="webmcp" type="application/json" href="https://listingrail.com/.well-known/webmcp.json">` and loads `/webmcp.js` automatically.

### 2. Embed in your own web app or browser extension

```html
<script defer src="https://listingrail.com/webmcp.js"></script>
```

Or initialize programmatically with a custom target, `fetch`, or API base:

```js
// Set window.__LISTINGRAIL_WEBMCP_NO_AUTO__ = true before loading if you want manual control
const handle = window.ListingrailWebMCP.registerListingrailWebMCP({
  apiBase: "https://listingrail.com",
});

console.log(handle.listTools().map((t) => t.name));
const ukPortals = await handle.callTool("list_sources", { country: "GB", kind: "sale" });
console.log(ukPortals);

// Unregister cleanly via AbortSignal + unregisterTool fallback
handle.unregister();
```

### 3. Verify locally (Node 18+, zero dependencies)

```bash
# Offline unit tests (mocked Chrome 160 document.modelContext + legacy navigator.modelContext + declarative forms)
npm test

# Live keyless smoke check against https://listingrail.com
npm run verify:live
```

## Discovery Manifests & Remote MCP

- **WebMCP Manifest**: `https://listingrail.com/.well-known/webmcp.json`
- **WebMCP Runtime Script**: `https://listingrail.com/webmcp.js`
- **Remote MCP (Listings, Streamable HTTP)**: `https://listingrail.com/mcp`
- **Remote MCP (Managed Data Feeds, keyless samples)**: `https://listingrail.com/mcp/feeds`
- **MCP Server Card**: `https://listingrail.com/.well-known/mcp/server-card.json`
- **Agent Quickstart**: `https://listingrail.com/agents.md`
- **LLM Index**: `https://listingrail.com/llms.txt`

## Pricing & API Keys

- **Free**: $0/mo — 250 listings/month, 1 daily monitor, no card ([get a free key](https://listingrail.com/#key))
- **Pack**: $9 one-off — 2,500 credits, never expire
- **Lite**: $10/mo — 2,500 listings/month, 1 monitor
- **Starter**: $49/mo ($470/yr, 20% off) — 25,000 listings/month, 3 daily monitors
- **Growth**: $149/mo ($1,430/yr, 20% off) — 90,000 listings/month, 10 daily monitors
- **Dedicated Feed**: $499/mo ($4,790/yr, 20% off) — 250,000 listings/month + 25 unmetered daily monitors
- **Managed Custom Feed**: from $1,500/mo — S3 Parquet, Snowflake, BigQuery, Postgres, or Webhook ([request a quote](https://listingrail.com/feeds/))

All self-serve plans include a 14-day money-back guarantee. See full details at [https://listingrail.com/pricing/](https://listingrail.com/pricing/) and [https://listingrail.com/docs/](https://listingrail.com/docs/).

## License

MIT — see [LICENSE](./LICENSE).
