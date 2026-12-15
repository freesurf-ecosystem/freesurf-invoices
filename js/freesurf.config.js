/**
 * FreeSurf — Shared Brand & Domain Configuration
 * ==============================================
 * This is the SINGLE SOURCE OF TRUTH for all domain and brand values.
 *
 * To migrate domains (e.g., freesurf.tools → freesurf.to → free.surf):
 *   1. Change ROOT_DOMAIN below
 *   2. Update Cloudflare DNS / Worker routes
 *   3. Update Supabase redirect URLs in dashboard
 *   4. Update Google Search Console
 *   5. Redeploy all projects
 *
 * Nothing else in any codebase should hardcode domain or brand strings.
 */

const ROOT_DOMAIN = "freesurf.tools";

const config = {
  ROOT_DOMAIN,
  // The same files are served on free.surf/invoices and invoices.freesurf.tools;
  // a browser only accepts a cookie for the domain it is on.
  COOKIE_DOMAIN:
    typeof location !== "undefined" && /(^|\.)free\.surf$/.test(location.hostname)
      ? ".free.surf"
      : `.${ROOT_DOMAIN}`,
  BRAND_NAME: "FreeSurf",
  BRAND_TAGLINE: "Free tools for freelancers & small businesses",
  URLS: {
    home: `https://${ROOT_DOMAIN}`,
    auth: `https://auth.${ROOT_DOMAIN}`,
    invoices: `https://invoices.${ROOT_DOMAIN}`,
    links: `https://links.${ROOT_DOMAIN}`,
    post: `https://post.${ROOT_DOMAIN}`,
    hire: `https://hire.${ROOT_DOMAIN}`,
    pdf: `https://pdf.${ROOT_DOMAIN}`,
    scanner: `https://scanner.${ROOT_DOMAIN}`,
    contact: `mailto:hello@${ROOT_DOMAIN}`,
  },
  AUTH: {
    COOKIE_NAME: "freesurf_session",
    COOKIE_MAX_AGE: 60 * 60 * 24 * 30,
    SUPABASE_URL: "https://jstojewashwoswsskwjk.supabase.co",
    SUPABASE_ANON_KEY:
      "sb_publishable_-nyuPas2pnqOcHMNJUCHog_xUlJbtuU",
  },
  TOOLS: [
    { name: "Invoices", url_subdomain: "invoices", status: "live", description: "Free invoice generator — no account required" },
    { name: "Links", url_subdomain: "links", status: "live", description: "Free link-in-bio pages" },
    { name: "Post", url_subdomain: "post", status: "beta", description: "Cross-post to social platforms" },
    { name: "Hire", url_subdomain: "hire", status: "coming-soon", description: "Contractor hiring hub" },
    { name: "PDF", url_subdomain: "pdf", status: "planned", description: "PDF reader, viewer, editor & e-sign" },
    { name: "Scanner", url_subdomain: "scanner", status: "planned", description: "PDF, QR & OCR scanner" },
  ],
};

Object.freeze(config);
Object.freeze(config.URLS);
Object.freeze(config.AUTH);
Object.freeze(config.TOOLS);

export default config;
