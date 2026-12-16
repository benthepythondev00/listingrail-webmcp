#!/usr/bin/env node
/**
 * Self-contained offline unit tests for the standalone listingrail-webmcp package.
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, "..");
const webmcp = require(join(repoRoot, "webmcp.js"));
const manifest = JSON.parse(readFileSync(join(repoRoot, "schemas", "webmcp.json"), "utf8"));

function makeMockFetch() {
  return async (url, init = {}) => {
    if (url.endsWith("/v1/sources")) {
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            sources: [
              { source: "rightmove", countries: ["GB"], kinds: ["sale", "rent"], filters: ["minPrice"], location: "SW11", details: false, credits_per_row: 1 },
              { source: "realtor", countries: ["US"], kinds: ["sale", "rent"], filters: ["minPrice"], location: "Austin, TX", details: true, credits_per_row: 1 },
            ],
          }),
      };
    }
    if (url.includes("/v1/demo?source=rightmove")) {
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            source: "rightmove",
            location: "Manchester",
            type: "sale",
            listings: [{ id: "1", price: 240000, currency: "GBP", raw: { dropMe: true } }],
          }),
      };
    }
    if (url.endsWith("/feeds/samples/rightmove.json")) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ capturedAt: "2026-12-16", rows: [{ id: "1" }, { id: "2" }] }),
      };
    }
    if (url.endsWith("/v1/feed-sample")) {
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            city: "Manchester",
            started: "2026-11-14",
            monitors: [{ monitor_id: 1, source: "rightmove", location: "Manchester", new_count: 1, price_changed_count: 1, removed_count: 0, new: [{ id: "n1" }], price_changed: [{ id: "p1" }], removed: [] }],
          }),
      };
    }
    if (url.endsWith("/v1/listings/search")) {
      assert.equal(init.headers.Authorization, "Bearer re_demo");
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ source: "rightmove", location: "SW11", credits_used: 1, credits_remaining: 249, listings: [{ id: "a", raw: {} }] }),
      };
    }
    if (url.endsWith("/v1/listings/details")) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ credits_used: 1, credits_remaining: 248, listing: { id: "a", raw: {} } }),
      };
    }
    if (url.endsWith("/v1/account")) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ plan: "free", credits_remaining: 248, credits_used_this_period: 2, low_credits: false, upgrade_urls: {} }),
      };
    }
    return { ok: false, status: 404, text: async () => JSON.stringify({ detail: "not found" }) };
  };
}

async function run() {
  const registered = [];
  let signalRef = null;
  const handle = webmcp.registerListingrailWebMCP({
    apiBase: "https://listingrail.com",
    fetch: makeMockFetch(),
    modelContext: {
      registerTool: (tool, opts) => {
        registered.push(tool);
        signalRef = opts && opts.signal;
      },
    },
    annotateForms: false,
  });

  assert.equal(registered.length, 8);
  assert.deepEqual(
    registered.map((t) => t.name),
    manifest.tools.map((t) => t.name)
  );

  const uk = await handle.callTool("list_sources", { country: "GB" });
  assert.equal(uk.count, 1);

  const demo = await handle.callTool("get_demo_listings", { source: "rightmove", city: "Manchester" });
  assert.equal(demo.mode, "sample");
  assert.equal("raw" in demo.listings[0], false);

  const feed = await handle.callTool("get_feed_sample", { source: "rightmove", limit: 1 });
  assert.equal(feed.rows.length, 1);

  const diff = await handle.callTool("get_daily_diff_sample", { source: "rightmove" });
  assert.equal(diff.monitors.length, 1);

  const est = await handle.callTool("estimate_plan_and_pricing", { monthly_listings: 90000, daily_monitors: 10, billing: "annual" });
  assert.equal(est.recommended_plan, "Growth");
  assert.equal(est.estimated_annual_usd, 1430);

  const liveSearch = await handle.callTool("search_listings", { source: "rightmove", location: "SW11", api_key: "re_demo" });
  assert.equal(liveSearch.ok, true);
  assert.equal("raw" in liveSearch.listings[0], false);

  const details = await handle.callTool("get_listing_details", { source: "realtor", url: "https://example.com/p/1", api_key: "re_demo" });
  assert.equal(details.ok, true);

  const usage = await handle.callTool("get_account_usage", { api_key: "re_demo" });
  assert.equal(usage.ok, true);
  assert.equal(usage.credits_remaining, 248);

  handle.unregister();
  assert.equal(signalRef.aborted, true);

  console.log("ok: standalone listingrail-webmcp package tests passed (8 tools verified)");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
