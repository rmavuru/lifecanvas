import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
  access,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const source = fileURLToPath(new URL("../", import.meta.url));
const origin = "https://mynextself.app";
const workspaceRoutes = [
  "/focus/",
  "/today/",
  "/investments/",
  "/visualizer/",
  "/countdown/",
  "/settings/",
];

async function fixture(context, siteUrl) {
  const cwd = await mkdtemp(join(tmpdir(), "lifecanvas-seo-"));
  context.after(() => rm(cwd, { recursive: true, force: true }));
  const dist = join(cwd, "dist");
  await mkdir(dist);
  await Promise.all([
    cp(join(source, "index.html"), join(dist, "index.html")),
    cp(join(source, "public"), dist, { recursive: true }),
  ]);
  const generate = () =>
    run(process.execPath, [join(source, "scripts/generate-seo.mjs")], {
      cwd,
      env: { ...process.env, SITE_URL: siteUrl },
    });
  return { dist, generate };
}

const htmlFor = (dist, path) =>
  readFile(join(dist, path, "index.html"), "utf8");

test("production output indexes public utility pages and includes working destinations", async (context) => {
  const { dist, generate } = await fixture(context, origin);
  await generate();
  const robots = await readFile(join(dist, "robots.txt"), "utf8");
  assert.match(robots, /^Allow: \/$/m);
  assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`));

  const sitemap = await readFile(join(dist, "sitemap.xml"), "utf8");
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (entry) => entry[1],
  );
  assert.equal(locations.length, 18);
  assert.equal(new Set(locations).size, 18);
  assert.ok(locations.includes(`${origin}/`));
  assert.ok(locations.includes(`${origin}/tools/`));
  assert.equal(
    locations.filter(
      (location) =>
        location.startsWith(`${origin}/tools/`) &&
        location !== `${origin}/tools/`,
    ).length,
    16,
  );

  await access(join(dist, "social-card.jpg"));
  const titles = new Set();
  for (const location of locations) {
    const url = new URL(location);
    assert.equal(url.origin, origin);
    const html = await htmlFor(dist, url.pathname);
    assert.ok(html.includes(`<link rel="canonical" href="${location}">`));
    assert.ok(html.includes(`<meta property="og:url" content="${location}">`));
    assert.ok(
      html.includes(
        `<meta property="og:image" content="${origin}/social-card.jpg">`,
      ),
    );
    assert.doesNotMatch(html, /name="robots" content="noindex/);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(
      title && !titles.has(title),
      `Missing or duplicate title for ${location}`,
    );
    titles.add(title);
    for (const [, href] of html.matchAll(/href="(\/(?!\/)[^"]*)"/g)) {
      const path = new URL(href, origin).pathname;
      await access(join(dist, path, path.endsWith("/") ? "index.html" : ""));
    }
  }

  for (const path of workspaceRoutes) {
    assert.ok(!locations.includes(origin + path));
    assert.match(
      await htmlFor(dist, path),
      /name="robots" content="noindex,follow"/,
    );
  }
});

test("preview output suppresses indexing and does not advertise an origin", async (context) => {
  const { dist, generate } = await fixture(context, "");
  await generate();
  assert.match(
    await readFile(join(dist, "robots.txt"), "utf8"),
    /^Disallow: \/$/m,
  );
  await assert.rejects(access(join(dist, "sitemap.xml")), { code: "ENOENT" });
  const toolDirs = await readdir(join(dist, "tools"), { withFileTypes: true });
  const tools = toolDirs
    .filter((entry) => entry.isDirectory())
    .map((entry) => `/tools/${entry.name}/`);
  assert.equal(tools.length, 16);
  for (const path of ["/", "/tools/", ...workspaceRoutes, ...tools]) {
    const html = await htmlFor(dist, path);
    assert.match(html, /name="robots" content="noindex,follow"/);
    assert.doesNotMatch(html, /rel="canonical"|property="og:url"/);
  }
});

test("a site URL with a path is rejected", async (context) => {
  const { generate } = await fixture(context, `${origin}/workspace/`);
  await assert.rejects(generate(), /SITE_URL must be an HTTPS origin/);
});

test("the app shell exposes standalone install metadata and matching icons", async (context) => {
  const { dist, generate } = await fixture(context, "");
  await generate();
  assert.match(
    await htmlFor(dist, "/"),
    /rel="manifest" href="\/app\.webmanifest"/,
  );
  const manifest = JSON.parse(
    await readFile(join(dist, "app.webmanifest"), "utf8"),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/focus/");
  assert.deepEqual(
    manifest.icons.map((icon) => icon.sizes),
    ["192x192", "512x512", "512x512"],
  );
  for (const { src, sizes } of manifest.icons) {
    const png = await readFile(join(dist, src));
    const [width, height] = sizes.split("x").map(Number);
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.deepEqual(
      [png.readUInt32BE(16), png.readUInt32BE(20)],
      [width, height],
    );
  }
});

test("includes public notices, private legal pages and a real static 404 document", async (context) => {
  const { dist, generate } = await fixture(context, origin);
  await generate();
  const notices = await htmlFor(dist, "/notices/");
  const links = [...notices.matchAll(/href="\/licenses\/([^"]+)"/g)].map(
    (match) => match[1],
  );
  for (const name of [
    "react",
    "react-dom",
    "scheduler",
    "lucide-react",
    "vite",
  ]) {
    const filename = links.find((link) =>
      new RegExp(`^${name}-[0-9]`).test(link),
    );
    assert.ok(filename, `Missing notice for ${name}`);
    const installed = JSON.parse(
      await readFile(`node_modules/${name}/package.json`, "utf8"),
    );
    assert.equal(filename, `${name}-${installed.version}.txt`);
    assert.equal(
      await readFile(join(dist, "licenses", filename), "utf8"),
      await readFile(
        `node_modules/${name}/${name === "vite" ? "LICENSE.md" : "LICENSE"}`,
        "utf8",
      ),
    );
  }
  for (const font of ["inter", "fraunces"])
    assert.match(
      await readFile(join(dist, "licenses", `${font}-OFL.txt`), "utf8"),
      /SIL OPEN FONT LICENSE/i,
    );
  for (const route of ["privacy", "terms", "support"])
    assert.match(await htmlFor(dist, route), /noindex,follow/);
  assert.match(
    await readFile(join(dist, "404.html"), "utf8"),
    /Page not found/,
  );
});

test("publishes crawlable MyNextSelf copy and support without release placeholders", async (context) => {
  const { dist, generate } = await fixture(context, "https://mynextself.app");
  await generate();
  const home = await htmlFor(dist, "/");
  assert.match(home, /<h1>Become who you want to be\.<\/h1>/);
  assert.match(home, /https:\/\/mynextself\.app\/social-card\.jpg/);
  assert.match(home, /Start Your Journey/);
  assert.match(home, /\/brand\/legacy-root\.js/);
  for (const route of ["privacy", "terms", "support"]) {
    const html = await htmlFor(dist, route);
    assert.match(html, /mailto:mynextself\.app@gmail\.com/);
    assert.doesNotMatch(html, /awaiting approval|LifeCanvas|date placeholder/i);
  }
  const privacy = await htmlFor(dist, "privacy");
  const terms = await htmlFor(dist, "terms");
  for (const html of [privacy, terms])
    assert.match(html, /<time datetime="2026-12-03">December 3, 2026<\/time>/);
  assert.match(privacy, /12 months after resolving an inquiry/);
  assert.match(terms, /Indiana, United States.*mandatory consumer protections/);
  const icon = await readFile(join(dist, "social-card.jpg"));
  assert.equal(icon.readUInt16BE(0), 0xffd8);
});

test("permits only Cloudflare's injected script origin and keeps the beacon same-origin", async (context) => {
  const { dist, generate } = await fixture(context, origin);
  await generate();
  const headers = await readFile(join(dist, "_headers"), "utf8");
  const csp = headers.match(/^ {2}Content-Security-Policy: (.+)$/m)?.[1];
  assert.equal(
    csp,
    "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  );
  for (const route of ["/", "/focus/", "/countdown/", "/privacy/"]) {
    assert.doesNotMatch(
      await htmlFor(dist, route),
      /static\.cloudflareinsights\.com/,
    );
  }
  assert.match(
    await htmlFor(dist, "/privacy/"),
    /Cloudflare Web Analytics measures site visits and page performance/,
  );
});
