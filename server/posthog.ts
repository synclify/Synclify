import { PostHog, type CaptureExceptionOptions } from "posthog-node";

export const DEFAULT_POSTHOG_HOST = "https://eu.i.posthog.com";
export const DEFAULT_POSTHOG_API_HOST = "eu.i.posthog.com";
export const DEFAULT_POSTHOG_ASSET_HOST = "eu-assets.i.posthog.com";

export type PostHogServerConfig = {
  apiKey: string;
  host: string;
};

export type PostHogProxyHosts = {
  apiHost: string;
  assetHost: string;
};

export function resolvePostHogConfig(
  env: NodeJS.ProcessEnv = process.env,
): PostHogServerConfig {
  const apiKey = (env.POSTHOG_API_KEY || env.POSTHOG_KEY || "").trim();
  const host = (env.POSTHOG_HOST || "").trim() || DEFAULT_POSTHOG_HOST;

  return { apiKey, host };
}

export function resolvePostHogProxyHosts(
  hostInput: string | undefined = process.env.POSTHOG_HOST,
): PostHogProxyHosts {
  const raw = (hostInput || "").trim() || DEFAULT_POSTHOG_HOST;

  try {
    const normalized = /^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`;
    const apiHost = new URL(normalized).host;
    if (!apiHost) {
      return {
        apiHost: DEFAULT_POSTHOG_API_HOST,
        assetHost: DEFAULT_POSTHOG_ASSET_HOST,
      };
    }

    const assetHost = apiHost.includes(".i.posthog.com")
      ? apiHost.replace(".i.posthog.com", "-assets.i.posthog.com")
      : apiHost;

    return { apiHost, assetHost };
  } catch {
    return {
      apiHost: DEFAULT_POSTHOG_API_HOST,
      assetHost: DEFAULT_POSTHOG_ASSET_HOST,
    };
  }
}

export function createServerPostHog(
  env: NodeJS.ProcessEnv = process.env,
): PostHog | null {
  const { apiKey, host } = resolvePostHogConfig(env);
  if (!apiKey) {
    return null;
  }

  const client = new PostHog(apiKey, {
    host,
    enableExceptionAutocapture: true,
  });

  void client.register({
    service: "synclify-server",
  });

  return client;
}

let posthogClient: PostHog | null = null;

export function initPostHog(
  env: NodeJS.ProcessEnv = process.env,
): PostHog | null {
  if (!posthogClient) {
    posthogClient = createServerPostHog(env);
  }
  return posthogClient;
}

export function getPostHog(): PostHog | null {
  return posthogClient;
}

export function captureServerException(
  error: unknown,
  options?: CaptureExceptionOptions,
): void {
  posthogClient?.captureException(error, options);
}

export async function shutdownPostHog(): Promise<void> {
  const client = posthogClient;
  posthogClient = null;
  if (client) {
    await client.shutdown();
  }
}
