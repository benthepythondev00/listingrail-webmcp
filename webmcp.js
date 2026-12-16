/**
 * Listingrail WebMCP Client-Side Agent Tools (W3C WebML CG WebMCP Draft)
 *
 * Registers 8 structured, schema-validated property-data tools on
 * `document.modelContext` (Chrome 156+ / W3C WebML CG Draft) with automatic
 * fallback to legacy `navigator.modelContext` (`registerTool` and `provideContext`).
 * Also enhances existing Listingrail signup and custom-feed forms with declarative
 * `toolname` / `tooldescription` attributes (human-in-the-loop, no autosubmit).
 *
 * Zero dependencies. Safe no-op on browsers without WebMCP support.
 * Canonical discovery manifest: https://listingrail.com/.well-known/webmcp.json
 * Remote MCP fallback: https://listingrail.com/mcp and https://listingrail.com/mcp/feeds
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === "object") {
    root.ListingrailWebMCP = api;
    if (typeof document !== "undefined" && !root.__LISTINGRAIL_WEBMCP_NO_AUTO__) {
      const boot = () => {
        try {
          root.__listingrailWebMCP = api.registerListingrailWebMCP();
        } catch (_err) {
          /* Never interfere with host page execution */
        }
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot, { once: true });
      } else {
        boot();
      }
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "1.0.0";
  const SPEC = "W3C WebML CG WebMCP Draft (2026-11)";
  const DEFAULT_API_BASE = "https://listingrail.com";
  const MANIFEST_URL = "https://listingrail.com/.well-known/webmcp.json";
  const MCP_URL = "https://listingrail.com/mcp";
  const MCP_FEEDS_URL = "https://listingrail.com/mcp/feeds";

  const ALL_SOURCES = [
    "zillow",
    "realtor",
    "zillow-rentals",
    "redfin",
    "redfin-rentals",
    "zumper",
    "padmapper",
    "apartments-com",
    "craigslist",
    "rightmove",
    "zoopla",
    "idealista",
    "immobiliare",
    "immobilienscout24",
    "kleinanzeigen",
    "fotocasa",
    "funda",
    "leboncoin",
    "daft",
    "otodom",
    "imovirtual",
    "hemnet",
    "bayut",
    "propertyfinder",
  ];

  const DETAIL_SOURCES = ["realtor", "redfin-rentals", "craigslist"];

  const FEED_SAMPLE_SOURCES = [
    { source: "zumper", portal: "Zumper", country: "US", kind: "rent", place: "Austin, TX" },
    { source: "zillow-rentals", portal: "Zillow Rentals", country: "US", kind: "rent", place: "New York, NY" },
    { source: "craigslist", portal: "Craigslist", country: "US", kind: "rent", place: "San Francisco, CA" },
    { source: "redfin", portal: "Redfin", country: "US", kind: "sale", place: "Seattle, WA" },
    { source: "realtor", portal: "Realtor.com", country: "US", kind: "sale", place: "Miami, FL" },
    { source: "apartments-com", portal: "Apartments.com", country: "US", kind: "rent", place: "Chicago, IL" },
    { source: "rightmove", portal: "Rightmove", country: "GB", kind: "sale", place: "Manchester" },
    { source: "zoopla", portal: "Zoopla", country: "GB", kind: "sale", place: "Birmingham" },
    { source: "idealista", portal: "Idealista", country: "ES", kind: "sale", place: "Madrid" },
    { source: "funda", portal: "Funda", country: "NL", kind: "sale", place: "Amsterdam" },
    { source: "leboncoin", portal: "Leboncoin", country: "FR", kind: "rent", place: "Paris" },
    { source: "immobiliare", portal: "Immobiliare.it", country: "IT", kind: "sale", place: "Milan" },
  ];

  // Canonical Listingrail pricing (mirrors rental-api/web/src/lib/plans.ts).
  const PLANS = [
    {
      name: "Free",
      slug: "free",
      usd_month: 0,
      usd_year: 0,
      credits: 250,
      monitors: 1,
      once: false,
      unmetered_monitors: false,
      tagline: "Sandbox key, no card",
      checkout_url: "https://listingrail.com/#key",
    },
    {
      name: "Pack",
      slug: "pack",
      usd_once: 9,
      credits: 2500,
      monitors: 1,
      once: true,
      unmetered_monitors: false,
      tagline: "One-off top-up, never expires",
      checkout_url: "https://buy.stripe.com/6oUbJ33Xm8c96Gy3Ec9AA05",
    },
    {
      name: "Lite",
      slug: "lite",
      usd_month: 10,
      credits: 2500,
      monitors: 1,
      once: false,
      unmetered_monitors: false,
      tagline: "Small hobby projects",
      checkout_url: "https://buy.stripe.com/eVqbJ30LagIFaWOb6E9AA07",
    },
    {
      name: "Starter",
      slug: "starter",
      usd_month: 49,
      usd_year: 470,
      annual_monthly_usd: 39,
      annual_save_usd: 118,
      credits: 25000,
      monitors: 3,
      once: false,
      unmetered_monitors: false,
      tagline: "Production apps & regional teams",
      checkout_url: "https://buy.stripe.com/6oUbJ3eC0dwt2qi7Us9AA0j",
      annual_checkout_url: "https://buy.stripe.com/bJe6oJdxW8c9gh81w49AA0D",
    },
    {
      name: "Growth",
      slug: "growth",
      usd_month: 149,
      usd_year: 1430,
      annual_monthly_usd: 119,
      annual_save_usd: 358,
      credits: 90000,
      monitors: 10,
      once: false,
      unmetered_monitors: false,
      tagline: "Multi-market analytics, proptech & AI agents",
      checkout_url: "https://buy.stripe.com/8x2cN7eC04ZX7KCeiQ9AA0k",
      annual_checkout_url: "https://buy.stripe.com/5kQdRbeC07859SK4Ig9AA0E",
    },
    {
      name: "Feed",
      slug: "feed",
      usd_month: 499,
      usd_year: 4790,
      annual_monthly_usd: 399,
      annual_save_usd: 1198,
      credits: 250000,
      monitors: 25,
      once: false,
      unmetered_monitors: true,
      tagline: "Unmetered daily change feeds + webhooks",
      checkout_url: "https://buy.stripe.com/7sY4gB2Ti2RPd4WfmU9AA06",
      annual_checkout_url: "https://buy.stripe.com/dRmfZj79y0JH9SKa2A9AA0F",
    },
  ];

  const EXTRA_OFFERS = {
    founding_pack: {
      name: "Founding Pack",
      usd_once: 99,
      credits: 25000,
      unit_usd: 0.004,
      notes: "One-off 25,000 credits, never expire, all 22 portals",
      url: "https://listingrail.com/pricing/",
    },
    turnkey_setup: {
      name: "Turnkey Setup",
      usd_once: 499,
      credits: 50000,
      notes: "48-hour custom data feed setup (API, CSV, or Webhook) plus 50,000 credits",
      url: "https://listingrail.com/feeds/",
    },
    managed_custom_feed: {
      name: "Managed Custom Feed",
      usd_month_from: 1500,
      annual_monthly_from: 1200,
      credits: "500,000+ / custom",
      notes: "Dedicated delivery to AWS S3 Parquet, Snowflake, BigQuery, Postgres, or Webhook with custom SLA",
      url: "https://listingrail.com/feeds/#quote",
    },
    metro_snapshots: {
      name: "One-Off Metro CSV Snapshots",
      usd_range: "$49-$149",
      notes: "Normalized facts-only CSV per metro and portal, no subscription, zero private-seller PII",
      url: "https://listingrail.com/snapshots/",
    },
  };

  function resolveApiBase(explicitBase) {
    if (explicitBase && typeof explicitBase === "string") {
      return explicitBase.replace(/\/+$/, "");
    }
    try {
      if (typeof location !== "undefined" && location && /^https?:$/i.test(location.protocol)) {
        if (location.hostname === "listingrail.com" || location.hostname === "127.0.0.1" || location.hostname === "localhost") {
          return location.origin.replace(/\/+$/, "");
        }
      }
    } catch (_err) {
      /* ignore non-browser env */
    }
    return DEFAULT_API_BASE;
  }

  function readSessionApiKey(explicitKey) {
    if (explicitKey && typeof explicitKey === "string" && explicitKey.trim()) {
      return explicitKey.trim();
    }
    try {
      if (typeof sessionStorage !== "undefined") {
        const stored = sessionStorage.getItem("listingrail_api_key") || sessionStorage.getItem("lr_api_key");
        if (stored && stored.trim()) return stored.trim();
      }
    } catch (_err) {
      /* storage unavailable */
    }
    return "";
  }

  async function fetchJson(fetchImpl, url, init) {
    const resp = await fetchImpl(url, init);
    const text = await resp.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_err) {
      data = { raw_text: text.slice(0, 500) };
    }
    if (!resp.ok) {
      return {
        ok: false,
        status: resp.status,
        error: data && (data.detail || data.error || data.message) ? data.detail || data.error || data.message : `HTTP ${resp.status}`,
        body: data,
      };
    }
    return { ok: true, status: resp.status, data };
  }

  function clampInt(value, fallback, min, max) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.trunc(n)));
  }

  function buildTools(options) {
    const opts = options || {};
    const apiBase = resolveApiBase(opts.apiBase);
    const fetchImpl = opts.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
    if (!fetchImpl) {
      throw new Error("ListingrailWebMCP requires a Fetch API implementation.");
    }

    return [
      {
        name: "list_sources",
        title: "List Listingrail property portals",
        description:
          "List all 24 real-estate listing sources across 22 US, UK, EU, and UAE portals with supported countries, sale/rent kinds, accepted filters, and location formats. Keyless and free (0 credits). Call this first before search_listings.",
        inputSchema: {
          type: "object",
          properties: {
            country: {
              type: "string",
              description: "Optional 2-letter ISO country code filter (e.g. 'US', 'GB', 'ES', 'DE', 'FR', 'IT', 'NL', 'AE').",
            },
            kind: {
              type: "string",
              enum: ["sale", "rent"],
              description: "Optional listing type filter: 'sale' or 'rent'.",
            },
            details_only: {
              type: "boolean",
              description: "When true, return only sources that support full single-listing detail lookups.",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            count: { type: "integer" },
            sources: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  source: { type: "string" },
                  countries: { type: "array", items: { type: "string" } },
                  kinds: { type: "array", items: { type: "string" } },
                  filters: { type: "array", items: { type: "string" } },
                  location: { type: "string" },
                  details: { type: "boolean" },
                  credits_per_row: { type: "integer" },
                },
                required: ["source", "countries", "kinds", "location"],
              },
            },
            docs_url: { type: "string" },
          },
          required: ["count", "sources", "docs_url"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: false,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          const res = await fetchJson(fetchImpl, `${apiBase}/v1/sources`, {
            method: "GET",
            headers: { Accept: "application/json" },
          });
          if (!res.ok) {
            return {
              count: 0,
              sources: [],
              error: res.error,
              status: res.status,
              docs_url: `${DEFAULT_API_BASE}/sources/`,
            };
          }
          let items = Array.isArray(res.data && res.data.sources) ? res.data.sources : [];
          if (args.country) {
            const cc = String(args.country).trim().toUpperCase();
            items = items.filter((s) => Array.isArray(s.countries) && s.countries.includes(cc));
          }
          if (args.kind) {
            const k = String(args.kind).trim().toLowerCase();
            items = items.filter((s) => Array.isArray(s.kinds) && s.kinds.includes(k));
          }
          if (args.details_only === true) {
            items = items.filter((s) => Boolean(s.details));
          }
          return {
            count: items.length,
            sources: items,
            docs_url: `${DEFAULT_API_BASE}/sources/`,
          };
        },
      },

      {
        name: "get_demo_listings",
        title: "Fetch keyless sample property listings",
        description:
          "Read real normalized sample property listings from Listingrail with no API key and 0 credits. Omit source and city to list all available demo portal/city pairs, or pass source and city (e.g. source='rightmove', city='Manchester') to inspect live normalized JSON rows.",
        inputSchema: {
          type: "object",
          properties: {
            source: {
              type: "string",
              enum: ALL_SOURCES,
              description: "Optional portal key (e.g. 'rightmove', 'zillow-rentals', 'idealista'). Omit to list available demo cities.",
            },
            city: {
              type: "string",
              description: "City name matching a sample from the keyless catalog (e.g. 'Manchester', 'Austin', 'Madrid').",
            },
            type: {
              type: "string",
              enum: ["rent", "sale"],
              description: "Optional listing type ('rent' or 'sale').",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            mode: { type: "string", enum: ["catalog", "sample", "error"] },
            samples: { type: "array" },
            source: { type: "string" },
            location: { type: "string" },
            type: { type: "string" },
            count: { type: "integer" },
            listings: { type: "array" },
            get_key_url: { type: "string" },
          },
          required: ["mode", "get_key_url"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: true,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          const params = new URLSearchParams();
          if (args.source) params.set("source", String(args.source).trim());
          if (args.city) params.set("city", String(args.city).trim());
          if (args.type) params.set("type", String(args.type).trim());
          const qs = params.toString();
          const url = `${apiBase}/v1/demo${qs ? `?${qs}` : ""}`;
          const res = await fetchJson(fetchImpl, url, {
            method: "GET",
            headers: { Accept: "application/json" },
          });
          if (!res.ok) {
            return {
              mode: "error",
              status: res.status,
              error: res.error,
              get_key_url: `${DEFAULT_API_BASE}/#key`,
            };
          }
          if (Array.isArray(res.data && res.data.samples)) {
            return {
              mode: "catalog",
              count: res.data.samples.length,
              samples: res.data.samples,
              get_key_url: `${DEFAULT_API_BASE}/#key`,
            };
          }
          const listings = Array.isArray(res.data && res.data.listings)
            ? res.data.listings.map(({ raw: _raw, ...rest }) => rest)
            : [];
          return {
            mode: "sample",
            source: res.data.source || args.source || "",
            location: res.data.location || args.city || "",
            type: res.data.type || args.type || "",
            snapshot_date: res.data.snapshot_date || null,
            count: listings.length,
            listings,
            get_key_url: res.data.get_key || `${DEFAULT_API_BASE}/#key`,
          };
        },
      },

      {
        name: "get_feed_sample",
        title: "Inspect B2B managed data feed samples",
        description:
          "Inspect keyless 25-row normalized B2B real-estate feed samples across 12 US, UK, and EU portals (CSV and JSON download links included). Omit source to list all 12 sample feeds, or specify a source to inspect its normalized rows.",
        inputSchema: {
          type: "object",
          properties: {
            source: {
              type: "string",
              enum: FEED_SAMPLE_SOURCES.map((f) => f.source),
              description: "Optional portal source key from the 12 B2B feed samples (e.g. 'rightmove', 'zillow-rentals', 'idealista').",
            },
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 25,
              description: "Maximum sample rows to return when source is set (default 5, max 25).",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            mode: { type: "string", enum: ["catalog", "sample", "error"] },
            feeds: { type: "array" },
            source: { type: "string" },
            row_count: { type: "integer" },
            rows: { type: "array" },
            csv_url: { type: "string" },
            json_url: { type: "string" },
            feeds_page_url: { type: "string" },
          },
          required: ["mode", "feeds_page_url"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: true,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          if (!args.source) {
            return {
              mode: "catalog",
              feeds: FEED_SAMPLE_SOURCES.map((f) => ({
                ...f,
                csv_url: `${DEFAULT_API_BASE}/feeds/samples/${f.source}.csv`,
                json_url: `${DEFAULT_API_BASE}/feeds/samples/${f.source}.json`,
              })),
              feeds_page_url: `${DEFAULT_API_BASE}/feeds/`,
            };
          }
          const src = String(args.source).trim();
          const match = FEED_SAMPLE_SOURCES.find((f) => f.source === src);
          if (!match) {
            return {
              mode: "error",
              error: `Unsupported feed sample source '${src}'. Valid sources: ${FEED_SAMPLE_SOURCES.map((f) => f.source).join(", ")}.`,
              feeds_page_url: `${DEFAULT_API_BASE}/feeds/`,
            };
          }
          const limit = clampInt(args.limit, 5, 1, 25);
          const jsonUrl = `${apiBase}/feeds/samples/${encodeURIComponent(src)}.json`;
          const res = await fetchJson(fetchImpl, jsonUrl, {
            method: "GET",
            headers: { Accept: "application/json" },
          });
          if (!res.ok) {
            return {
              mode: "error",
              status: res.status,
              error: res.error,
              feeds_page_url: `${DEFAULT_API_BASE}/feeds/`,
            };
          }
          const allRows = Array.isArray(res.data && res.data.rows) ? res.data.rows : [];
          return {
            mode: "sample",
            source: src,
            portal: match.portal,
            country: match.country,
            kind: match.kind,
            place: match.place,
            captured_at: (res.data && (res.data.capturedAt || res.data.captured_at)) || null,
            total_sample_rows: allRows.length,
            row_count: Math.min(limit, allRows.length),
            rows: allRows.slice(0, limit),
            csv_url: `${DEFAULT_API_BASE}/feeds/samples/${src}.csv`,
            json_url: `${DEFAULT_API_BASE}/feeds/samples/${src}.json`,
            feeds_page_url: `${DEFAULT_API_BASE}/feeds/`,
          };
        },
      },

      {
        name: "get_daily_diff_sample",
        title: "Read live daily property change diff sample",
        description:
          "Read the latest live 06:20 UTC daily monitor diff sample (new listings, price drops with old_price -> new_price, and 2-check confirmed removals) from Listingrail's Manchester Rightmove and Zoopla monitors. Keyless and free.",
        inputSchema: {
          type: "object",
          properties: {
            source: {
              type: "string",
              enum: ["rightmove", "zoopla"],
              description: "Optional portal filter ('rightmove' or 'zoopla').",
            },
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 25,
              description: "Maximum rows per change bucket (new, price_changed, removed). Default 5.",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            city: { type: "string" },
            started: { type: "string" },
            monitors: { type: "array" },
            monitors_page_url: { type: "string" },
          },
          required: ["monitors", "monitors_page_url"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: true,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          const limit = clampInt(args.limit, 5, 1, 25);
          const res = await fetchJson(fetchImpl, `${apiBase}/v1/feed-sample`, {
            method: "GET",
            headers: { Accept: "application/json" },
          });
          if (!res.ok) {
            return {
              city: "Manchester",
              monitors: [],
              error: res.error,
              status: res.status,
              monitors_page_url: `${DEFAULT_API_BASE}/monitors/`,
            };
          }
          let monitors = Array.isArray(res.data && res.data.monitors) ? res.data.monitors : [];
          if (args.source) {
            const want = String(args.source).trim().toLowerCase();
            monitors = monitors.filter((m) => String(m.source || "").toLowerCase() === want);
          }
          const trimmed = monitors.map((m) => ({
            monitor_id: m.monitor_id,
            source: m.source,
            location: m.location,
            checked_at: m.checked_at,
            previous_check: m.previous_check,
            listings_seen: m.listings_seen,
            new_count: m.new_count,
            price_changed_count: m.price_changed_count,
            removed_count: m.removed_count,
            new: Array.isArray(m.new) ? m.new.slice(0, limit) : [],
            price_changed: Array.isArray(m.price_changed) ? m.price_changed.slice(0, limit) : [],
            removed: Array.isArray(m.removed) ? m.removed.slice(0, limit) : [],
          }));
          return {
            city: (res.data && res.data.city) || "Manchester",
            started: (res.data && res.data.started) || "2026-11-14",
            schedule: "06:20 UTC daily",
            monitors: trimmed,
            monitors_page_url: `${DEFAULT_API_BASE}/monitors/`,
          };
        },
      },

      {
        name: "estimate_plan_and_pricing",
        title: "Recommend Listingrail plan and pricing",
        description:
          "Compare canonical Listingrail API, monitor, and managed data feed plans, compute per-listing cost and 20% annual prepaid savings, and recommend the lowest-cost plan for a target monthly listing volume and daily monitor count.",
        inputSchema: {
          type: "object",
          properties: {
            monthly_listings: {
              type: "integer",
              minimum: 0,
              description: "Expected number of listings fetched per month (1 credit = 1 listing returned).",
            },
            daily_monitors: {
              type: "integer",
              minimum: 0,
              description: "Number of daily saved-search change monitors needed.",
            },
            billing: {
              type: "string",
              enum: ["monthly", "annual"],
              description: "Preferred billing cadence ('monthly' or 'annual' for 20% off on Starter/Growth/Feed).",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            recommended_plan: { type: "string" },
            billing: { type: "string" },
            estimated_monthly_usd: { type: "number" },
            checkout_url: { type: "string" },
            guarantee: { type: "string" },
            plans: { type: "array" },
            extra_offers: { type: "object" },
            pricing_page_url: { type: "string" },
          },
          required: ["recommended_plan", "billing", "checkout_url", "guarantee", "plans", "pricing_page_url"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: false,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          const needListings = clampInt(args.monthly_listings, 250, 0, 10000000);
          const needMonitors = clampInt(args.daily_monitors, 1, 0, 1000);
          const billing = args.billing === "annual" ? "annual" : "monthly";

          const recurring = PLANS.filter((p) => !p.once);
          let pick = recurring.find((p) => p.credits >= needListings && p.monitors >= needMonitors);

          if (!pick) {
            return {
              recommended_plan: "Managed Custom Feed",
              billing,
              estimated_monthly_usd: billing === "annual" ? 1200 : 1500,
              reason: `Requested ${needListings.toLocaleString("en-US")} listings/mo and ${needMonitors} monitors exceeds self-serve Feed (250,000 credits + 25 unmetered daily monitors).`,
              checkout_url: EXTRA_OFFERS.managed_custom_feed.url,
              guarantee: "14-day money-back guarantee on all self-serve plans; custom SLA on Managed Custom Feed",
              plans: PLANS,
              extra_offers: EXTRA_OFFERS,
              pricing_page_url: `${DEFAULT_API_BASE}/pricing/`,
            };
          }

          const effectiveMonthly =
            billing === "annual" && pick.annual_monthly_usd ? pick.annual_monthly_usd : pick.usd_month;
          const checkoutUrl =
            billing === "annual" && pick.annual_checkout_url ? pick.annual_checkout_url : pick.checkout_url;

          return {
            recommended_plan: pick.name,
            billing,
            estimated_monthly_usd: effectiveMonthly,
            estimated_annual_usd: billing === "annual" && pick.usd_year ? pick.usd_year : effectiveMonthly * 12,
            included_credits: pick.credits,
            included_monitors: pick.monitors,
            unit_usd_per_listing: pick.credits && effectiveMonthly ? Number((effectiveMonthly / pick.credits).toFixed(5)) : 0,
            checkout_url: checkoutUrl,
            guarantee: "14-day money-back guarantee on all self-serve plans; cancel anytime via Manage subscription link",
            plans: PLANS,
            extra_offers: EXTRA_OFFERS,
            pricing_page_url: `${DEFAULT_API_BASE}/pricing/`,
          };
        },
      },

      {
        name: "search_listings",
        title: "Search live property listings",
        description:
          "Run a live real-time property search across 24 portals in 13 countries via Listingrail's REST API. Costs 1 credit per listing returned (0 credits on empty results or portal errors). Requires a Listingrail API key (pass api_key or store in sessionStorage as 'listingrail_api_key'). For keyless testing, call get_demo_listings first.",
        inputSchema: {
          type: "object",
          required: ["source", "location"],
          properties: {
            source: {
              type: "string",
              enum: ALL_SOURCES,
              description: "Portal source key (call list_sources first for location formats and filters).",
            },
            location: {
              type: "string",
              description: "City, ZIP/postcode, or portal search URL in the format expected by the source.",
            },
            type: {
              type: "string",
              enum: ["rent", "sale"],
              description: "Optional listing type ('rent' or 'sale'). Defaults to the portal's primary kind.",
            },
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 50,
              description: "Number of listings to return (1-50, default 10). 1 credit per listing returned.",
            },
            minPrice: { type: "integer", minimum: 0, description: "Optional minimum price filter." },
            maxPrice: { type: "integer", minimum: 0, description: "Optional maximum price filter." },
            minBeds: { type: "integer", minimum: 0, description: "Optional minimum bedroom count." },
            api_key: {
              type: "string",
              description: "Listingrail API key ('re_...'). Optional if stored in sessionStorage.listingrail_api_key.",
            },
            include_raw: {
              type: "boolean",
              description: "Include raw upstream portal payloads (default false to save agent context tokens).",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            ok: { type: "boolean" },
            source: { type: "string" },
            location: { type: "string" },
            count: { type: "integer" },
            credits_used: { type: "integer" },
            credits_remaining: { type: "integer" },
            listings: { type: "array" },
            error: { type: "string" },
            signup_url: { type: "string" },
          },
          required: ["ok"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: true,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          const key = readSessionApiKey(args.api_key);
          if (!key) {
            return {
              ok: false,
              error:
                "Missing Listingrail API key. Get a free key (250 listings/mo, no card) at https://listingrail.com/#key or call get_demo_listings for keyless sample rows.",
              signup_url: `${DEFAULT_API_BASE}/#key`,
              demo_tool: "get_demo_listings",
            };
          }
          const body = {
            source: String(args.source || "").trim(),
            location: String(args.location || "").trim(),
            limit: clampInt(args.limit, 10, 1, 50),
          };
          if (args.type) body.type = String(args.type).trim();
          if (args.minPrice !== undefined && args.minPrice !== null) body.minPrice = clampInt(args.minPrice, 0, 0, 1000000000);
          if (args.maxPrice !== undefined && args.maxPrice !== null) body.maxPrice = clampInt(args.maxPrice, 0, 0, 1000000000);
          if (args.minBeds !== undefined && args.minBeds !== null) body.minBeds = clampInt(args.minBeds, 0, 0, 50);

          const res = await fetchJson(fetchImpl, `${apiBase}/v1/listings/search`, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify(body),
          });
          if (!res.ok) {
            return {
              ok: false,
              status: res.status,
              error: typeof res.error === "string" ? res.error : JSON.stringify(res.error),
              details: res.body,
              signup_url: `${DEFAULT_API_BASE}/pricing/`,
            };
          }
          const rawListings = Array.isArray(res.data && res.data.listings) ? res.data.listings : [];
          const listings = args.include_raw
            ? rawListings
            : rawListings.map(({ raw: _raw, ...rest }) => rest);
          return {
            ok: true,
            source: res.data.source || body.source,
            location: res.data.location || body.location,
            type: res.data.type || body.type || null,
            count: listings.length,
            credits_used: res.data.credits_used,
            credits_remaining: res.data.credits_remaining,
            notice: res.data.notice || null,
            upgrade_url: res.data.upgrade_url || null,
            listings,
          };
        },
      },

      {
        name: "get_listing_details",
        title: "Fetch full details for one property listing",
        description:
          "Fetch full listing details by URL for detail-capable Listingrail sources (realtor, redfin-rentals, craigslist). Costs 1 credit (0 on failure). Requires a Listingrail API key.",
        inputSchema: {
          type: "object",
          required: ["source", "url"],
          properties: {
            source: {
              type: "string",
              enum: DETAIL_SOURCES,
              description: "Detail-capable portal source key: 'realtor', 'redfin-rentals', or 'craigslist'.",
            },
            url: {
              type: "string",
              description: "Canonical listing URL returned by search_listings.",
            },
            api_key: {
              type: "string",
              description: "Listingrail API key ('re_...'). Optional if stored in sessionStorage.listingrail_api_key.",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            ok: { type: "boolean" },
            source: { type: "string" },
            listing: { type: ["object", "null"] },
            credits_used: { type: "integer" },
            credits_remaining: { type: "integer" },
            error: { type: "string" },
          },
          required: ["ok"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: true,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          const key = readSessionApiKey(args.api_key);
          if (!key) {
            return {
              ok: false,
              error: "Missing Listingrail API key. Get a free key (250 listings/mo) at https://listingrail.com/#key.",
              signup_url: `${DEFAULT_API_BASE}/#key`,
            };
          }
          const res = await fetchJson(fetchImpl, `${apiBase}/v1/listings/details`, {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify({
              source: String(args.source || "").trim(),
              url: String(args.url || "").trim(),
            }),
          });
          if (!res.ok) {
            return {
              ok: false,
              status: res.status,
              error: typeof res.error === "string" ? res.error : JSON.stringify(res.error),
              details: res.body,
            };
          }
          const listing = res.data && res.data.listing ? (({ raw: _raw, ...rest }) => rest)(res.data.listing) : null;
          return {
            ok: true,
            source: args.source,
            listing,
            credits_used: res.data.credits_used,
            credits_remaining: res.data.credits_remaining,
          };
        },
      },

      {
        name: "get_account_usage",
        title: "Check Listingrail credit balance and upgrade links",
        description:
          "Inspect the current Listingrail plan, remaining credits, period usage, and pre-filled Stripe checkout/upgrade links for a Listingrail API key. Free (0 credits).",
        inputSchema: {
          type: "object",
          properties: {
            api_key: {
              type: "string",
              description: "Listingrail API key ('re_...'). Optional if stored in sessionStorage.listingrail_api_key.",
            },
          },
        },
        outputSchema: {
          type: "object",
          properties: {
            ok: { type: "boolean" },
            plan: { type: "string" },
            credits_remaining: { type: "integer" },
            credits_used_this_period: { type: "integer" },
            low_credits: { type: "boolean" },
            upgrade_urls: { type: "object" },
            error: { type: "string" },
          },
          required: ["ok"],
        },
        annotations: {
          readOnlyHint: true,
          untrustedContentHint: false,
          consequentialHint: false,
          debugging: false,
        },
        execute: async function (input) {
          const args = input || {};
          const key = readSessionApiKey(args.api_key);
          if (!key) {
            return {
              ok: false,
              error: "Missing Listingrail API key. Pass api_key or get a free key at https://listingrail.com/#key.",
              signup_url: `${DEFAULT_API_BASE}/#key`,
            };
          }
          const res = await fetchJson(fetchImpl, `${apiBase}/v1/account`, {
            method: "GET",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${key}`,
            },
          });
          if (!res.ok) {
            return {
              ok: false,
              status: res.status,
              error: typeof res.error === "string" ? res.error : JSON.stringify(res.error),
            };
          }
          return {
            ok: true,
            plan: res.data.plan,
            billing_interval: res.data.billing_interval,
            credits_remaining: res.data.credits_remaining,
            credits_used_this_period: res.data.credits_used_this_period,
            low_credits: Boolean(res.data.low_credits),
            upgrade_urls: res.data.upgrade_urls || {},
            annual_note: res.data.annual_note || null,
          };
        },
      },
    ];
  }

  /**
   * Annotate existing signup and custom-feed forms on Listingrail pages with
   * W3C WebMCP Declarative API attributes (human-in-the-loop: intentionally omits
   * `toolautosubmit` so the browser requires user review before submission).
   */
  function annotateDeclarativeForms(doc) {
    const annotated = [];
    if (!doc || typeof doc.querySelectorAll !== "function") return annotated;

    const keyForms = doc.querySelectorAll("form.key:not(#open)");
    keyForms.forEach((form, idx) => {
      if (!form.getAttribute("toolname")) {
        const name = idx === 0 ? "request_free_api_key" : `request_free_api_key_${idx + 1}`;
        form.setAttribute("toolname", name);
        form.setAttribute(
          "tooldescription",
          "Request a free Listingrail API key (250 live property listings per month, 1 daily monitor, no credit card). Requires user confirmation before submit."
        );
        const emailInput = form.querySelector('input[name="email"]');
        if (emailInput && !emailInput.getAttribute("toolparamdescription")) {
          emailInput.setAttribute("toolparamdescription", "Work or developer email address to receive the free Listingrail API key.");
        }
        annotated.push({ toolname: name, formSelector: "form.key" });
      }
    });

    const quoteForms = doc.querySelectorAll("form.quote, form[data-quote-form]");
    quoteForms.forEach((form, idx) => {
      if (!form.getAttribute("toolname")) {
        const name = idx === 0 ? "request_custom_feed_quote" : `request_custom_feed_quote_${idx + 1}`;
        form.setAttribute("toolname", name);
        form.setAttribute(
          "tooldescription",
          "Request a Managed Custom Real Estate Data Feed quote ($1,500+/mo; AWS S3 Parquet, Snowflake, BigQuery, Postgres, or Webhook). Requires user confirmation before submit."
        );
        const paramHints = {
          email: "Work email address for the feed proposal.",
          company: "Company or team name.",
          portals: "Target property portals and countries (e.g. Rightmove UK, Zillow US, Idealista ES).",
          delivery: "Preferred delivery destination (S3 Parquet, Snowflake, BigQuery, Postgres, CSV, Webhook).",
          budget: "Estimated monthly budget tier.",
          notes: "Schema, cadence, or volume requirements.",
        };
        Object.keys(paramHints).forEach((field) => {
          const el = form.querySelector(`[name="${field}"]`);
          if (el && !el.getAttribute("toolparamdescription")) {
            el.setAttribute("toolparamdescription", paramHints[field]);
          }
        });
        annotated.push({ toolname: name, formSelector: "form.quote" });
      }
    });

    return annotated;
  }

  function detectModelContextTargets(opts) {
    const targets = [];
    if (opts && opts.modelContext) {
      targets.push({ label: "custom", mc: opts.modelContext });
      return targets;
    }
    const docMc = typeof document !== "undefined" && document && document.modelContext ? document.modelContext : null;
    const navMc = typeof navigator !== "undefined" && navigator && navigator.modelContext ? navigator.modelContext : null;
    if (docMc) targets.push({ label: "document.modelContext", mc: docMc });
    if (navMc && navMc !== docMc) targets.push({ label: "navigator.modelContext", mc: navMc });
    return targets;
  }

  function registerListingrailWebMCP(options) {
    const opts = options || {};
    const tools = buildTools(opts);
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const targets = detectModelContextTargets(opts);
    const registeredTargets = [];
    const registeredNames = [];
    const errors = [];

    const registerPromises = [];

    for (const entry of targets) {
      const mc = entry.mc;
      if (typeof mc.registerTool === "function") {
        let countForTarget = 0;
        for (const tool of tools) {
          try {
            const reg = controller ? mc.registerTool(tool, { signal: controller.signal }) : mc.registerTool(tool);
            if (reg && typeof reg.then === "function") {
              registerPromises.push(
                reg.catch((err) => {
                  errors.push({ target: entry.label, tool: tool.name, message: String(err && err.message ? err.message : err) });
                })
              );
            }
            countForTarget += 1;
            if (!registeredNames.includes(tool.name)) registeredNames.push(tool.name);
          } catch (err) {
            errors.push({ target: entry.label, tool: tool.name, message: String(err && err.message ? err.message : err) });
          }
        }
        if (countForTarget > 0) registeredTargets.push(entry.label);
        if (registerPromises.length > 0 && typeof mc.waitForToolsUntil === "function") {
          try {
            mc.waitForToolsUntil(Promise.allSettled(registerPromises));
          } catch (_err) {
            /* ignore unsupported waitForToolsUntil signature */
          }
        }
      } else if (typeof mc.provideContext === "function") {
        try {
          const res = mc.provideContext({ tools });
          if (res && typeof res.then === "function") {
            registerPromises.push(
              res.catch((err) => {
                errors.push({ target: entry.label, tool: "*", message: String(err && err.message ? err.message : err) });
              })
            );
          }
          registeredTargets.push(`${entry.label}:provideContext`);
          for (const tool of tools) {
            if (!registeredNames.includes(tool.name)) registeredNames.push(tool.name);
          }
        } catch (err) {
          errors.push({ target: entry.label, tool: "*", message: String(err && err.message ? err.message : err) });
        }
      }
    }

    const declarativeForms =
      opts.annotateForms === false ? [] : annotateDeclarativeForms(opts.document || (typeof document !== "undefined" ? document : null));

    const toolMap = new Map(tools.map((t) => [t.name, t]));

    return {
      version: VERSION,
      spec: SPEC,
      apiBase: resolveApiBase(opts.apiBase),
      manifestUrl: MANIFEST_URL,
      remoteMcpUrl: MCP_URL,
      remoteFeedsMcpUrl: MCP_FEEDS_URL,
      registeredTargets,
      registeredTools: registeredNames,
      declarativeForms,
      errors,
      ready: Promise.allSettled(registerPromises),
      listTools: function () {
        return tools.map(({ execute: _exec, ...meta }) => meta);
      },
      callTool: async function (name, input) {
        const tool = toolMap.get(name);
        if (!tool) {
          throw new Error(`Unknown Listingrail WebMCP tool: '${name}'.`);
        }
        return await tool.execute(input || {});
      },
      unregister: function () {
        if (controller && !controller.signal.aborted) {
          controller.abort();
        }
        for (const entry of targets) {
          const mc = entry.mc;
          if (typeof mc.unregisterTool === "function") {
            for (const tool of tools) {
              try {
                mc.unregisterTool(tool.name);
              } catch (_err) {
                /* ignore already-unregistered tools */
              }
            }
          }
        }
      },
    };
  }

  return {
    VERSION,
    SPEC,
    ALL_SOURCES,
    DETAIL_SOURCES,
    FEED_SAMPLE_SOURCES,
    PLANS,
    EXTRA_OFFERS,
    buildTools,
    annotateDeclarativeForms,
    registerListingrailWebMCP,
  };
});
