import {isHtmlContent, shouldProcessContentType} from './config';

export default {
    async fetch(request: Request, env: any, ctx: any): Promise<Response> {
        const currentUrl = new URL(request.url);
        const targetHostname = env.TARGET_HOSTNAME;
        const targetProtocol = env.TARGET_PROTOCOL;
        const proxyHostname = currentUrl.host;
        const proxyProtocol = currentUrl.protocol;

        // 302重定向逻辑：当访问路径不以START_PATH开头时重定向
        if (!currentUrl.pathname.startsWith(env.START_PATH) &&
            currentUrl.pathname !== '/favicon.ico' &&
            !currentUrl.pathname.startsWith('/assets/')) {
            const redirectUrl = `${currentUrl.protocol}//${currentUrl.host}${env.START_PATH}${currentUrl.search}`;
            return Response.redirect(redirectUrl, 302);
        }

        const modifiedRequestHeaders = new Headers(request.headers);
        modifiedRequestHeaders.set("Host", targetHostname);
        if (env.REFERER) {
            modifiedRequestHeaders.set("Referer", env.REFERER);
        }

        // 使用配置的目标协议，确保正确的 URL 格式
        const upstreamUrl = `${targetProtocol}://${targetHostname}${currentUrl.pathname}${currentUrl.search}`;
        const upstreamResponse = await fetch(upstreamUrl, {
            method: request.method,
            headers: modifiedRequestHeaders,
            body: request.body,
            redirect: "manual"
        });

        const modifiedResponseHeaders = new Headers(upstreamResponse.headers);

        if (env.ENABLE_CORS === "true") {
            modifiedResponseHeaders.set("Access-Control-Allow-Origin", env.ACCESS_CONTROL_ORIGIN);
        }

        if (modifiedResponseHeaders.has("Location")) {
            const location = modifiedResponseHeaders.get("Location")!;
            const targetUrl = `${targetProtocol}://${targetHostname}`;
            const proxyUrl = `${proxyProtocol}//${proxyHostname}`;
            modifiedResponseHeaders.set("Location",
                location
                    .replace(targetUrl, proxyUrl)
                    .replace(`//${targetHostname}`, proxyUrl)
            );
        }

        if (env.REMOVE_SECURITY_HEADERS === "true") {
            modifiedResponseHeaders.delete("Content-Security-Policy");
            modifiedResponseHeaders.delete("Content-Security-Policy-Report-Only");
            modifiedResponseHeaders.delete("Clear-Site-Data");
        }

        const responseContentType = modifiedResponseHeaders.get("Content-Type") || "";

        if (shouldProcessContentType(responseContentType)) {
            let responseBody = await upstreamResponse.text();

            if (env.ENABLE_CONTENT_REPLACEMENT === "true") {
                const targetUrl = `${targetProtocol}://${targetHostname}`;
                const proxyUrl = `${proxyProtocol}//${proxyHostname}`;
                responseBody = responseBody
                    .split(targetUrl).join(proxyUrl)
                    .split(`//${targetHostname}`).join(proxyUrl);
            }

            if (isHtmlContent(responseContentType) && env.ENABLE_HTML_INJECTION === "true" && env.INJECTION_HTML) {
                // 使用 replace 方法，更简单直接
                const closingBodyTag = "</body>";
                responseBody = responseBody.replace(closingBodyTag, env.INJECTION_HTML + closingBodyTag);
            }

            return new Response(responseBody, {
                status: upstreamResponse.status,
                headers: modifiedResponseHeaders
            });
        }

        return new Response(upstreamResponse.body, {
            status: upstreamResponse.status,
            headers: modifiedResponseHeaders
        });
    }
};
