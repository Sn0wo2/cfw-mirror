import { parseConfig, type Env } from "./config.ts";
import { rewriteResponse } from "./rewrite.ts";

export type { Env };

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const config = parseConfig(env);
    if (config instanceof Response) {
      return config;
    }

    const incomingUrl = new URL(request.url);
    const proxyOrigin = incomingUrl.origin;

    if (config.cors && request.method === "OPTIONS") {
      const headers = new Headers({
        "Access-Control-Allow-Origin": config.accessControlOrigin,
        "Access-Control-Max-Age": "86400",
      });
      const method = request.headers.get("Access-Control-Request-Method");
      if (method) headers.set("Access-Control-Allow-Methods", method);
      const requestedHeaders = request.headers.get("Access-Control-Request-Headers");
      if (requestedHeaders) headers.set("Access-Control-Allow-Headers", requestedHeaders);
      return new Response(null, { status: 204, headers });
    }

    if (config.startPath !== "/" && incomingUrl.pathname === "/") {
      return Response.redirect(proxyOrigin + config.startPath + incomingUrl.search, 302);
    }

    const upstreamUrl = new URL(config.target.origin + incomingUrl.pathname + incomingUrl.search);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("Accept-Encoding", "identity");
    if (config.referer) requestHeaders.set("Referer", config.referer);

    let upstream: Response;
    try {
      upstream = await fetch(upstreamUrl, {
        method: request.method,
        headers: requestHeaders,
        body: request.body,
        redirect: "manual",
      });
    } catch {
      return new Response(`Upstream request to ${config.target.origin} failed`, { status: 502 });
    }

    return rewriteResponse(upstream, request, config, upstreamUrl, proxyOrigin);
  },
};
