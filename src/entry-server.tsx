import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { pages, seoFor, SITE } from "./data/seo";

/** Build-time only: vite.config.ts writes each of these to a real HTML file. */
const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function head(path: string) {
  const seo = seoFor(path);
  const title = escape(seo.title);
  const description = escape(seo.description);
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    seo.canonical
      ? `<link rel="canonical" href="${seo.canonical}" />`
      : `<meta name="robots" content="noindex" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Danish Waheed" />`,
    `<meta property="og:url" content="${seo.canonical ?? `${SITE}/`}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${seo.image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escape(seo.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${seo.image}" />`,
  ];
  if (seo.jsonLd.length) {
    const data = JSON.stringify({ "@context": "https://schema.org", "@graph": seo.jsonLd });
    tags.push(`<script type="application/ld+json">${data.replace(/</g, "\\u003c")}</script>`);
  }
  return tags.join("\n    ");
}

const page = (path: string) => ({
  head: head(path),
  body: renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>
  ),
});

export function render() {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join("\n")}
</urlset>
`;
  return {
    sitemap,
    pages: [
      ...pages.map((path) => ({ file: path === "/" ? "index.html" : `${path.slice(1)}/index.html`, ...page(path) })),
      { file: "404.html", ...page("/404") },
    ],
  };
}
