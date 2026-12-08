import type { Plugin } from 'vite';

/** Production-only CSP for the Super Admin SPA. Skipped in Vite HMR. */
export function spaContentSecurityPolicy(): Plugin {
  return {
    name: 'dasi-spa-csp',
    transformIndexHtml(html, ctx) {
      if (ctx.server) return html;
      const apiBase = process.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      let apiOrigin = 'http://localhost:5000';
      try {
        apiOrigin = new URL(apiBase, 'http://localhost:5000').origin;
      } catch {
        apiOrigin = 'http://localhost:5000';
      }
      const csp = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self'",
        `connect-src 'self' ${apiOrigin}`,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join('; ');
      return html.replace(
        /<head>/i,
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`,
      );
    },
  };
}
