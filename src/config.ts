export interface Env {
  TARGET_ORIGIN?: string;
  START_PATH?: string;
  ENABLE_CORS?: string;
  ACCESS_CONTROL_ORIGIN?: string;
  ENABLE_HTML_INJECTION?: string;
  ENABLE_CONTENT_REPLACEMENT?: string;
  REMOVE_SECURITY_HEADERS?: string;
  REFERER?: string;
  INJECTION_HTML?: string;
}

const BOOLEAN_KEYS = [
  "ENABLE_CORS",
  "ENABLE_HTML_INJECTION",
  "ENABLE_CONTENT_REPLACEMENT",
  "REMOVE_SECURITY_HEADERS",
] as const;

export interface Config {
  target: URL;
  startPath: string;
  cors: boolean;
  accessControlOrigin: string;
  contentReplacement: boolean;
  htmlInjection: boolean;
  removeSecurityHeaders: boolean;
  referer?: string;
  injectionHtml?: string;
}

function isEnabled(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === "true";
}

export function parseConfig(env: Env): Config | Response {
  const rawOrigin = env.TARGET_ORIGIN?.trim();
  if (!rawOrigin) {
    return new Response(
      'TARGET_ORIGIN is missing (e.g. "https://example.com"). Upload it with: wrangler secret put TARGET_ORIGIN',
      { status: 500 },
    );
  }
  let target: URL;
  try {
    target = new URL(rawOrigin);
  } catch {
    return new Response(`TARGET_ORIGIN "${rawOrigin}" is not a valid URL`, { status: 500 });
  }
  if (
    (target.protocol !== "http:" && target.protocol !== "https:") ||
    target.username ||
    target.password ||
    target.pathname !== "/" ||
    target.search ||
    target.hash
  ) {
    return new Response('TARGET_ORIGIN must be a bare http(s) origin, e.g. "https://example.com"', {
      status: 500,
    });
  }

  const startPath = env.START_PATH?.trim().replace(/\/+$/, "") || "/";
  if (!startPath.startsWith("/")) {
    return new Response('START_PATH must start with "/" (e.g. "/releases")', { status: 500 });
  }

  for (const key of BOOLEAN_KEYS) {
    const value = env[key]?.trim().toLowerCase();
    if (value !== undefined && value !== "" && value !== "true" && value !== "false") {
      return new Response(`${key} must be "true" or "false"`, { status: 500 });
    }
  }

  return {
    target,
    startPath,
    cors: isEnabled(env.ENABLE_CORS),
    accessControlOrigin: env.ACCESS_CONTROL_ORIGIN?.trim() || "*",
    contentReplacement: isEnabled(env.ENABLE_CONTENT_REPLACEMENT),
    htmlInjection: isEnabled(env.ENABLE_HTML_INJECTION),
    removeSecurityHeaders: isEnabled(env.REMOVE_SECURITY_HEADERS),
    referer: env.REFERER?.trim() || undefined,
    injectionHtml: env.INJECTION_HTML?.trim() || undefined,
  };
}
