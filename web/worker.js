const ACCOUNTING_HTML_VERSION = "2026-04-26-0140";

function withNoStoreHeaders(response, extraHeaders = {}) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
  headers.set("CDN-Cache-Control", "no-cache, no-store, must-revalidate");
  headers.set("Cloudflare-CDN-Cache-Control", "no-cache, no-store, must-revalidate");
  Object.entries(extraHeaders).forEach(([key, value]) => headers.set(key, value));
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      const rewrittenUrl = new URL("/accounting.html", url.origin);
      rewrittenUrl.searchParams.set("v", ACCOUNTING_HTML_VERSION);
      const rewritten = new Request(rewrittenUrl, request);
      const response = await env.ASSETS.fetch(rewritten);
      return withNoStoreHeaders(response, {
        "X-Accounting-Version": ACCOUNTING_HTML_VERSION,
      });
    }

    if (url.pathname === "/accounting" || url.pathname === "/accounting/" || url.pathname === "/accounting.html") {
      const rewrittenUrl = new URL("/accounting.html", url.origin);
      rewrittenUrl.searchParams.set("v", ACCOUNTING_HTML_VERSION);
      const rewritten = new Request(rewrittenUrl, request);
      const response = await env.ASSETS.fetch(rewritten);
      return withNoStoreHeaders(response, {
        "X-Accounting-Version": ACCOUNTING_HTML_VERSION,
      });
    }

    if (url.pathname === "/sw.js" || url.pathname === "/manifest.webmanifest" || url.pathname === "/accounting-month-ledger.js") {
      const response = await env.ASSETS.fetch(request);
      return withNoStoreHeaders(response);
    }

    return env.ASSETS.fetch(request);
  },
};
