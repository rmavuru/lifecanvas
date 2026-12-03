import brand from "../src/brand.json" with { type: "json" };
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { releasePages } from "./release-pages.mjs";
import { pages } from "./seo-pages.mjs";

const base = process.env.SITE_URL?.trim();
const site = base ? new URL(base) : null;
if (
  site &&
  (site.protocol !== "https:" ||
    site.username ||
    site.password ||
    site.pathname !== "/" ||
    site.search ||
    site.hash)
) {
  throw new Error(
    "SITE_URL must be an HTTPS origin, such as https://mynextself.app.",
  );
}

const rootTitle = `${brand.name} — Make Your Time Meaningful`;
const rootDescription = brand.description;
const toolsTitle = "Free online tools for your time";
const toolsDescription = `Choose a free timer, ambient sound, event countdown or time visualizer. Use ${brand.name} in your browser.`;
const appRoutes = [
  ["/focus/", "Focus Studio"],
  ["/today/", "Today"],
  ["/investments/", "Life Investments"],
  ["/visualizer/", "Life Journey"],
  ["/countdown/", "Countdown Studio"],
  ["/settings/", "Settings"],
];
const out = "dist";
const toolPath = (slug) => `/tools/${slug}/`;
const escape = (value) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

function metadata({
  title,
  description,
  path,
  noindex = false,
  application = false,
}) {
  const url = site && new URL(path, site).href;
  const image = site && new URL(brand.socialImage, site).href;
  const json =
    url && application
      ? JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: brand.name,
          url,
          description,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
        }).replaceAll("<", "\\u003c")
      : null;
  return [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${escape(brand.name)}">`,
    `<meta property="og:title" content="${escape(title)}">`,
    `<meta property="og:description" content="${escape(description)}">`,
    url && `<link rel="canonical" href="${escape(url)}">`,
    url && `<meta property="og:url" content="${escape(url)}">`,
    image && `<meta property="og:image" content="${escape(image)}">`,
    image &&
      `<meta property="og:image:alt" content="${escape(brand.socialAlt)}">`,
    image && '<meta name="twitter:card" content="summary_large_image">',
    (noindex || !site) && '<meta name="robots" content="noindex,follow">',
    json && `<script type="application/ld+json">${json}</script>`,
  ]
    .filter(Boolean)
    .join("\n    ");
}

function layout(meta, content) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${metadata(meta)}
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="${escape(brand.icon)}" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="manifest" href="/app.webmanifest">
    <link rel="stylesheet" href="/tools/landing.css">
  </head>
  <body>
    <a class="skip" href="#content">Skip to content</a>
    <header class="site-header">
      <a class="wordmark" href="/"><img src="${escape(brand.icon)}" width="25" height="25" alt="">${escape(brand.name)}</a>
      <nav aria-label="Primary"><a href="/tools/">All tools</a> <a href="/focus/">Focus Studio</a></nav>
    </header>
    <main id="content">${content}</main>
    <footer class="site-footer"><a href="/">${escape(brand.name)}</a><div>${escape(brand.tagline)}<br>${escape(brand.shortDescription)}<br>© ${new Date().getUTCFullYear()} ${escape(brand.name)}</div><nav aria-label="About and support"><a href="/privacy/">Privacy Policy</a> · <a href="/terms/">Terms of Service</a> · <a href="/notices/">Third-party Notices</a> · <a href="/support/">Support</a></nav></footer>
  </body>
</html>
`;
}

async function writePage(path, html) {
  const folder = join(out, path);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "index.html"), html);
}

function withMetadata(shell, meta) {
  return shell.replace("</head>", `    ${metadata(meta)}\n  </head>`);
}

const cleanShell = (await readFile(join(out, "index.html"), "utf8"))
  .replace(/<title>[^<]*<\/title>\s*/i, "")
  .replace(
    /<meta\s+(?:name="description"|property="og:[^"]+")\s+[^>]*>\s*/gi,
    "",
  );

await Promise.all([
  writePage(
    "/",
    layout(
      {
        title: rootTitle,
        description: rootDescription,
        path: "/",
        application: true,
      },
      `<script src="/brand/legacy-root.js" defer></script>
      <section class="hero home-hero">
        <div>
          <h1>${escape(brand.tagline)}</h1>
          <p>Focus on what matters. Invest in yourself. Visualize your journey. Make every day count.</p>
          <div class="home-actions"><a class="action" href="/today/">Start Your Journey</a><a class="action action-secondary" href="#features">Explore MyNextSelf</a></div>
          <p class="trust">Completely free · No ads · No account required</p>
        </div>
        <img class="home-mark" src="/brand/compass-light.svg" width="260" height="260" alt="">
      </section>
      <section id="features" aria-labelledby="feature-title">
        <h2 id="feature-title">${escape(brand.secondaryTagline)}</h2>
        <div class="tools-list">
        ${[
          ["Focus Studio", "Master your attention.", "/focus/"],
          ["Life Investments", "Invest time in yourself.", "/investments/"],
          ["Life Journey", "Visualize your lifetime.", "/visualizer/"],
          ["Countdown Studio", "Anticipate what matters.", "/countdown/"],
          ["Today", "Live with intention.", "/today/"],
          ["Daily Wisdom", "Find daily inspiration.", "/today/"],
        ]
          .map(
            ([label, description, link]) =>
              `<article><h3><a href="${link}">${label}</a></h3><p>${description}</p></article>`,
          )
          .join("")}
        </div>
      </section>`,
    ),
  ),
  ...appRoutes.map(([path, title]) =>
    writePage(
      path,
      withMetadata(cleanShell, {
        title: `${title} | ${brand.name}`,
        description: rootDescription,
        path,
        noindex: true,
      }),
    ),
  ),
  writePage(
    "/tools/",
    layout(
      {
        title: `${toolsTitle} | ${brand.name}`,
        description: toolsDescription,
        path: "/tools/",
      },
      `
    <div class="hero">
      <h1>${toolsTitle}</h1>
      <p>${toolsDescription}</p>
    </div>
    <div class="tools-list">
      ${pages
        .map(
          ({ slug, title, description }) => `<article>
        <h2><a href="${toolPath(slug)}">${escape(title)}</a></h2>
        <p>${escape(description)}</p>
      </article>`,
        )
        .join("\n")}
    </div>
  `,
    ),
  ),
  ...pages.map((page, index) =>
    writePage(
      toolPath(page.slug),
      layout(
        {
          title: `${page.title} | ${brand.name}`,
          description: page.description,
          path: toolPath(page.slug),
        },
        `
    <div class="hero">
      <h1>${escape(page.title)}</h1>
      <p>${escape(page.description)}</p>
      <a class="action" href="${escape(page.path)}">${escape(page.action)}</a>
    </div>
    <div class="guide">
      ${page.sections.map(([title, body]) => `<section><h2>${escape(title)}</h2><p>${escape(body)}</p></section>`).join("\n")}
    </div>
    <nav class="related" aria-label="Related tools">
      <h2>Explore more tools</h2>
      <ul>${[
        pages[(index + pages.length - 1) % pages.length],
        pages[(index + 1) % pages.length],
      ]
        .map(
          ({ slug, title }) =>
            `<li><a href="${toolPath(slug)}">${escape(title)}</a></li>`,
        )
        .join("")}
        <li><a href="/tools/">All ${escape(brand.name)} tools</a></li></ul>
    </nav>
  `,
      ),
    ),
  ),
]);

const notices = await Promise.all(
  ["react", "react-dom", "scheduler", "lucide-react", "vite"].map(
    async (name) => {
      const folder = fileURLToPath(
        new URL(`../node_modules/${name}/`, import.meta.url),
      );
      const pkg = JSON.parse(
        await readFile(join(folder, "package.json"), "utf8"),
      );
      const license = await readFile(
        join(folder, name === "vite" ? "LICENSE.md" : "LICENSE"),
        "utf8",
      );
      await writeFile(
        join(out, "licenses", `${name}-${pkg.version}.txt`),
        license,
      );
      return `<li><a href="/licenses/${name}-${pkg.version}.txt">${name} ${pkg.version}</a></li>`;
    },
  ),
);
const infoPages = [
  [
    "/notices/",
    "Third-party notices",
    `<p>Notices for bundled software and the frontend build helper. The Lucide notice includes applicable Feather terms.</p><ul>${notices.join("")}<li><a href="/licenses/inter-OFL.txt">Inter, SIL OFL 1.1</a></li><li><a href="/licenses/fraunces-OFL.txt">Fraunces, SIL OFL 1.1</a></li></ul>`,
  ],
  ...releasePages(process.env.RELEASE_EFFECTIVE_DATE),
];
await Promise.all(
  infoPages.map(([path, title, content]) =>
    writePage(
      path,
      layout(
        {
          title: `${title} | ${brand.name}`,
          description: title,
          path,
          noindex: true,
        },
        `<article class="policy"><h1>${title}</h1>${content}</article>`,
      ),
    ),
  ),
);
await writeFile(
  join(out, "404.html"),
  layout(
    {
      title: "Page not found",
      description: "This address could not be found.",
      path: "/404.html",
      noindex: true,
    },
    '<h1>Page not found</h1><p><a href="/">Return to MyNextSelf</a> or <a href="/tools/">browse the tools</a>.</p>',
  ),
);

const indexPaths = ["/", "/tools/", ...pages.map(({ slug }) => toolPath(slug))];
await writeFile(
  join(out, "robots.txt"),
  site
    ? `User-agent: *\nAllow: /\nSitemap: ${new URL("/sitemap.xml", site).href}\n`
    : "User-agent: *\nDisallow: /\n",
);
if (site) {
  const entries = indexPaths.map(
    (path) => `  <url><loc>${escape(new URL(path, site).href)}</loc></url>`,
  );
  await writeFile(
    join(out, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`,
  );
}

console.log(
  `Generated ${pages.length} utility landing pages, their directory, and ${appRoutes.length} app routes.`,
);

const manifestPath = join(out, "app.webmanifest");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
await writeFile(
  manifestPath,
  JSON.stringify(
    {
      ...manifest,
      name: brand.name,
      short_name: brand.name,
      description: brand.description,
      background_color: brand.themeColor,
      theme_color: brand.themeColor,
    },
    null,
    2,
  ) + "\n",
);
