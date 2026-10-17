import type { Config } from "./config.ts";

const REPLACEABLE_TYPES = [
  "text/html",
  "text/plain",
  "text/css",
  "text/javascript",
  "application/javascript",
  "application/json",
  "image/svg+xml",
  "text/xml",
  "application/xml",
  "application/rss+xml",
  "application/atom+xml",
];

export async function rewriteResponse(
  upstream: Response,
  request: Request,
  config: Config,
  upstreamUrl: URL,
  proxyOrigin: string,
): Promise<Response> {
  const headers = new Headers(upstream.headers);
  const mimeType = (headers.get("Content-Type") ?? "").split(";", 1)[0].trim().toLowerCase();

  if (config.cors) {
    headers.set("Access-Control-Allow-Origin", config.accessControlOrigin);
  }

  if (config.removeSecurityHeaders) {
    headers.delete("Content-Security-Policy");
    headers.delete("Content-Security-Policy-Report-Only");
    headers.delete("Clear-Site-Data");
  }

  const location = headers.get("Location");
  if (location !== null) {
    try {
      const redirect = new URL(location, upstreamUrl);
      if (redirect.origin === config.target.origin) {
        headers.set("Location", proxyOrigin + redirect.pathname + redirect.search + redirect.hash);
      }
    } catch {}
  }

  const replace = config.contentReplacement && REPLACEABLE_TYPES.includes(mimeType);
  const injectionHtml = config.htmlInjection && mimeType === "text/html" ? config.injectionHtml : undefined;
  const noBody = request.method === "HEAD" || upstream.status === 204 || upstream.status === 304;
  const responseInit: ResponseInit = {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  };

  if (noBody || (!replace && injectionHtml === undefined)) {
    return new Response(noBody ? null : upstream.body, responseInit);
  }

  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("ETag");

  const source = replace
    ? new Response(
        (await upstream.text())
          .split(config.target.origin)
          .join(proxyOrigin)
          .split(`//${config.target.hostname}`)
          .join(proxyOrigin),
        responseInit,
      )
    : new Response(upstream.body, responseInit);

  if (injectionHtml === undefined) {
    return source;
  }
  return new HTMLRewriter()
    .on("body", {
      element(element) {
        element.append(injectionHtml, { html: true });
      },
    })
    .transform(source);
}
