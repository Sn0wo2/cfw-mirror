export interface Env {
    TARGET_HOSTNAME: string;
    TARGET_PROTOCOL: string;

    ENABLE_CORS: string;
    ENABLE_HTML_INJECTION: string;
    ENABLE_CONTENT_REPLACEMENT: string;
    REMOVE_SECURITY_HEADERS: string;

    ACCESS_CONTROL_ORIGIN: string;
    REFERER: string;

    INJECTION_HTML: string;
}
