import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAKE_ORDER, PORTS, makeSlug, isUnknown } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const trucks = JSON.parse(await readFile(path.join(root, "data/truck-ports.json"), "utf8"));

const errors = [];

function fail(message) {
  errors.push(message);
}

async function exists(rel) {
  try {
    await stat(path.join(dist, rel));
    return true;
  } catch {
    return false;
  }
}

async function walk(dir, files = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, files);
    else files.push(full);
  }
  return files;
}

if (!(await exists("index.html"))) fail("Missing homepage");
if (!(await exists("sitemap.xml"))) fail("Missing sitemap.xml");
if (!(await exists("robots.txt"))) fail("Missing robots.txt");
if (!(await exists("ports/index.html"))) fail("Missing ports index");

for (const make of MAKE_ORDER) {
  if (!(await exists(`${makeSlug(make)}/index.html`))) fail(`Missing make hub ${make}`);
}

for (const port of Object.values(PORTS)) {
  if (!(await exists(`ports/${port.slug}/index.html`))) fail(`Missing port page ${port.slug}`);
}

for (const row of trucks) {
  const rel = `${makeSlug(row.make)}/${row.year}/index.html`;
  if (!(await exists(rel))) fail(`Missing year page ${rel}`);
}

const yearPages = trucks.length;
const makePages = MAKE_ORDER.length;
const portPages = Object.keys(PORTS).length;
if (yearPages !== 243) fail(`Expected 243 dataset rows, found ${yearPages}`);
if (makePages !== 9) fail(`Expected 9 makes, found ${makePages}`);
if (portPages !== 4) fail(`Expected 4 port guides, found ${portPages}`);

const homepage = await readFile(path.join(dist, "index.html"), "utf8");
if (!homepage.includes("Light Duty")) fail("Homepage is missing Light Duty");
if (!homepage.includes("Find my port")) fail("Homepage is missing lookup button");

for (const row of trucks.filter(isUnknown)) {
  const html = await readFile(path.join(dist, `${makeSlug(row.make)}/${row.year}/index.html`), "utf8");
  if (html.includes("No adapter needed") || html.includes("No Adapter Needed")) {
    fail(`Unknown page ${row.make} ${row.year} still says no adapter needed`);
  }
  if (!html.includes("not confirmed yet")) {
    fail(`Unknown page ${row.make} ${row.year} is missing unconfirmed copy`);
  }
  if (!html.includes("/ports/")) {
    fail(`Unknown page ${row.make} ${row.year} does not link to port guides`);
  }
}

const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
if (!robots.includes("https://truckportfinder.com/sitemap.xml")) fail("robots.txt does not point to sitemap");

const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const expectedSitemap = 1 + 1 + 4 + 9 + 243; // home, ports index, 4 ports, 9 makes, 243 years
if (sitemapUrls.length !== expectedSitemap) {
  fail(`Expected ${expectedSitemap} sitemap URLs, found ${sitemapUrls.length}`);
}
if (sitemapUrls.some((url) => !url.startsWith("https://truckportfinder.com"))) {
  fail("Sitemap contains a non-canonical host");
}

const htmlFiles = (await walk(dist)).filter((file) => file.endsWith(".html"));
const hrefs = [];
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  if (!html.includes("<title>") || !html.includes('name="description"') || !html.includes('rel="canonical"')) {
    fail(`Missing SEO tags in ${path.relative(dist, file)}`);
  }
  if (!html.includes('property="og:title"')) {
    fail(`Missing Open Graph tags in ${path.relative(dist, file)}`);
  }
  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    hrefs.push({ file, href: match[1] });
  }
}

for (const { file, href } of hrefs) {
  if (href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("#")) continue;
  const clean = href.split("#")[0].split("?")[0];
  if (!clean) continue;
  let target = clean;
  if (target.endsWith("/")) target += "index.html";
  if (target === "/") target = "/index.html";
  const resolved = target.startsWith("/")
    ? path.join(dist, target)
    : path.join(path.dirname(file), target);
  try {
    await stat(resolved);
  } catch {
    fail(`Broken link ${href} in ${path.relative(dist, file)}`);
  }
}

if (errors.length) {
  console.error(`Verification failed with ${errors.length} issue(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Verified ${htmlFiles.length} HTML files, ${sitemapUrls.length} sitemap URLs, and ${hrefs.length} links.`);
