// free.surf/invoices/* -> the static invoice maker.
//
// The home page is free.surf/invoices (no trailing slash, like every other
// free.surf page). The pages use relative links (./css/style.css) and the JS
// navigates with relative URLs (./auth.html), so each HTML page gets
// <base href="/invoices/"> to keep those inside the folder. This worker:
//   - serves the home page at /invoices and redirects /invoices/ there
//   - strips the /invoices prefix before asking the static assets
//   - puts the prefix back on redirects the assets send (/auth.html -> /auth)
//   - rewrites root-absolute links in HTML (404.html uses /css/...)
//   - points canonical and og:url at free.surf instead of invoices.freesurf.tools

const PREFIX = "/invoices";
const OLD_ORIGIN = "https://invoices.freesurf.tools";
const NEW_BASE = "https://free.surf/invoices";

// Translated landing pages, served by the main site at free.surf/<path>/invoices
// (freesurf-hire web/src/components/InvoicesSection/i18n.ts): [hreflang, path].
const LANGUAGES = [["es", "es"], ["pt-BR", "pt-br"], ["fr", "fr"], ["de", "de"], ["it", "it"]];
const ALTERNATES = [["en", NEW_BASE], ...LANGUAGES.map(([lang, path]) => [lang, `https://free.surf/${path}/invoices`]), ["x-default", NEW_BASE]]
  .map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`)
  .join("");

const isRootPath = (value) => value.startsWith("/") && !value.startsWith("//");

class PrefixAttribute {
  constructor(attr) {
    this.attr = attr;
  }
  element(el) {
    const value = el.getAttribute(this.attr);
    if (value && isRootPath(value)) el.setAttribute(this.attr, PREFIX + value);
  }
}

class MoveToNewDomain {
  constructor(attr) {
    this.attr = attr;
  }
  element(el) {
    const value = el.getAttribute(this.attr);
    if (value && value.startsWith(OLD_ORIGIN)) {
      const rest = value.slice(OLD_ORIGIN.length);
      el.setAttribute(this.attr, rest === "" || rest === "/" ? NEW_BASE : NEW_BASE + rest);
    }
  }
}

// Links to the home page go straight to /invoices rather than via a redirect.
const HOME_LINKS = new Set(["./", "./index.html", "index.html", "/"]);

class HomeLink {
  element(el) {
    if (HOME_LINKS.has(el.getAttribute("href") || "")) el.setAttribute("href", PREFIX);
  }
}

function rewriteHtml(response, isHome) {
  return new HTMLRewriter()
    .on("head", { element: (el) => { if (isHome) el.append(ALTERNATES, { html: true }); } })
    .on("head", { element: (el) => el.prepend(`<base href="${PREFIX}/">`, { html: true }) })
    .on("a[href]", new HomeLink())
    .on('link[rel="canonical"]', new MoveToNewDomain("href"))
    .on('meta[property="og:url"]', new MoveToNewDomain("content"))
    .on("[href]", new PrefixAttribute("href"))
    .on("[src]", new PrefixAttribute("src"))
    .on("form[action]", new PrefixAttribute("action"))
    .transform(response);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === PREFIX + "/") {
      url.pathname = PREFIX;
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname !== PREFIX && !url.pathname.startsWith(PREFIX + "/")) {
      return new Response("Not found", { status: 404 });
    }

    const assetUrl = new URL(url);
    assetUrl.pathname = url.pathname.slice(PREFIX.length) || "/";
    let response = await env.ASSETS.fetch(new Request(assetUrl, request));

    const location = response.headers.get("Location");
    if (location) {
      const target = new URL(location, assetUrl);
      if (target.origin === assetUrl.origin && !target.pathname.startsWith(PREFIX + "/")) {
        target.pathname = target.pathname === "/" ? PREFIX : PREFIX + target.pathname;
        response = new Response(response.body, response);
        response.headers.set("Location", target.pathname + target.search + target.hash);
      }
    }

    if ((response.headers.get("Content-Type") || "").includes("text/html")) {
      response = rewriteHtml(response, url.pathname === PREFIX);
    }
    return response;
  },
};
