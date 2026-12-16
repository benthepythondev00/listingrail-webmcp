#!/usr/bin/env node
/**
 * Live keyless verification of Listingrail WebMCP tools against https://listingrail.com.
 * Uses 0 credits and requires no API key.
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));
const webmcp = require(join(__dirname, "..", "webmcp.js"));

async function main() {
  const probeFetch = (url, init = {}) =>
    fetch(url, {
      ...init,
      headers: {
        ...(init.headers || {}),
        "X-IE-Probe": "1",
        "User-Agent": "listingrail-webmcp-verify/1.0",
      },
    });

  const registered = [];
  const handle = webmcp.registerListingrailWebMCP({
    apiBase: "https://listingrail.com",
    fetch: probeFetch,
    modelContext: {
      registerTool: (tool) => registered.push(tool.name),
    },
    annotateForms: false,
  });

  assert.equal(registered.length, 8);

  const sources = await handle.callTool("list_sources", {});
  assert.ok(sources.count >= 24, `Expected >=24 live sources, got ${sources.count}`);

  const demo = await handle.callTool("get_demo_listings", { source: "rightmove", city: "Manchester" });
  assert.equal(demo.mode, "sample");
  assert.ok(demo.listings.length >= 1, "Expected live demo listings for Rightmove Manchester");

  const feed = await handle.callTool("get_feed_sample", { source: "rightmove", limit: 3 });
  assert.equal(feed.mode, "sample");
  assert.equal(feed.rows.length, 3);

  const diff = await handle.callTool("get_daily_diff_sample", { limit: 2 });
  assert.ok(diff.monitors.length >= 1, "Expected live daily diff monitors");

  const pricing = await handle.callTool("estimate_plan_and_pricing", {
    monthly_listings: 25000,
    daily_monitors: 3,
    billing: "annual",
  });
  assert.equal(pricing.recommended_plan, "Starter");
  assert.equal(pricing.estimated_annual_usd, 470);

  console.log(
    JSON.stringify(
      {
        ok: true,
        registered_tools: registered.length,
        live_sources: sources.count,
        demo_rows: demo.listings.length,
        feed_sample_rows: feed.rows.length,
        diff_monitors: diff.monitors.length,
        recommended_plan: pricing.recommended_plan,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
