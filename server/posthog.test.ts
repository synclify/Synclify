import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_POSTHOG_API_HOST,
  DEFAULT_POSTHOG_ASSET_HOST,
  DEFAULT_POSTHOG_HOST,
  captureServerException,
  createServerPostHog,
  getPostHog,
  initPostHog,
  resolvePostHogConfig,
  resolvePostHogProxyHosts,
  shutdownPostHog,
} from "./posthog";

test("resolvePostHogConfig defaults to the EU PostHog host", () => {
  assert.deepEqual(resolvePostHogConfig({}), {
    apiKey: "",
    host: DEFAULT_POSTHOG_HOST,
  });
});

test("resolvePostHogConfig reads POSTHOG_API_KEY, POSTHOG_KEY fallback, and POSTHOG_HOST", () => {
  assert.deepEqual(
    resolvePostHogConfig({
      POSTHOG_API_KEY: " phc_primary ",
      POSTHOG_KEY: "phc_fallback",
      POSTHOG_HOST: " https://us.i.posthog.com ",
    }),
    {
      apiKey: "phc_primary",
      host: "https://us.i.posthog.com",
    },
  );

  assert.deepEqual(
    resolvePostHogConfig({
      POSTHOG_KEY: "phc_fallback",
    }),
    {
      apiKey: "phc_fallback",
      host: DEFAULT_POSTHOG_HOST,
    },
  );
});

test("resolvePostHogProxyHosts derives API and asset hosts from POSTHOG_HOST", () => {
  assert.deepEqual(resolvePostHogProxyHosts(undefined), {
    apiHost: DEFAULT_POSTHOG_API_HOST,
    assetHost: DEFAULT_POSTHOG_ASSET_HOST,
  });

  assert.deepEqual(resolvePostHogProxyHosts("https://eu.i.posthog.com"), {
    apiHost: "eu.i.posthog.com",
    assetHost: "eu-assets.i.posthog.com",
  });

  assert.deepEqual(resolvePostHogProxyHosts("https://us.i.posthog.com"), {
    apiHost: "us.i.posthog.com",
    assetHost: "us-assets.i.posthog.com",
  });

  assert.deepEqual(resolvePostHogProxyHosts("https://ph.example.com"), {
    apiHost: "ph.example.com",
    assetHost: "ph.example.com",
  });

  assert.deepEqual(resolvePostHogProxyHosts("://invalid"), {
    apiHost: DEFAULT_POSTHOG_API_HOST,
    assetHost: DEFAULT_POSTHOG_ASSET_HOST,
  });
});

test("createServerPostHog returns null when no API key is configured", () => {
  assert.equal(createServerPostHog({}), null);
});

test("initPostHog and shutdownPostHog manage client lifecycle safely", async () => {
  await shutdownPostHog();
  assert.equal(getPostHog(), null);
  assert.doesNotThrow(() => captureServerException(new Error("ignored")));

  const client = initPostHog({
    POSTHOG_API_KEY: "phc_test_key",
    POSTHOG_HOST: DEFAULT_POSTHOG_HOST,
  });
  assert.ok(client);
  assert.equal(getPostHog(), client);
  assert.equal(initPostHog({ POSTHOG_API_KEY: "phc_other_key" }), client);

  await shutdownPostHog();
  assert.equal(getPostHog(), null);
});
