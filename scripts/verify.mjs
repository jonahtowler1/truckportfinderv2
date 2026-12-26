import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAKE_ORDER, PORTS, makeSlug, isUnknown, displayPort, yearPath } from "./site.mjs";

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
if (!(await exists("og.png"))) fail("Missing og.png");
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

if (trucks.length !== 243) fail(`Expected 243 dataset rows, found ${trucks.length}`);

const homepage = await readFile(path.join(dist, "index.html"), "utf8");
if (!homepage.includes("Light Duty")) fail("Homepage is missing Light Duty");
if (!homepage.includes("Find my port")) fail("Homepage is missing lookup button");
if (!homepage.includes('"@type":"WebSite"')) fail("Homepage is missing WebSite JSON-LD");
if (!homepage.includes('property="og:image"')) fail("Homepage is missing og:image");

const unknownRows = trucks.filter(isUnknown);
if (unknownRows.length !== 13) fail(`Expected 13 unknown rows, found ${unknownRows.length}`);

for (const row of unknownRows) {
  const html = await readFile(path.join(dist, `${makeSlug(row.make)}/${row.year}/index.html`), "utf8");
  if (/no adapter needed/i.test(html) && !html.includes("match-9")) {
    fail(`Unknown page ${row.make} ${row.year} still says no adapter needed before a cab match`);
  }
  if (!html.includes("isn't confirmed") && !html.includes("not confirmed")) {
    fail(`Unknown page ${row.make} ${row.year} is missing unconfirmed copy`);
  }
  if (!html.includes('content="noindex, follow"')) {
    fail(`Unknown page ${row.make} ${row.year} is missing noindex`);
  }
  if (!html.includes('data-pins="6"') || !html.includes('data-pins="9"') || !html.includes('data-pins="16"')) {
    fail(`Unknown page ${row.make} ${row.year} is missing the 3-connector cheat sheet`);
  }
}

for (const row of trucks.filter((item) => !isUnknown(item))) {
  const html = await readFile(path.join(dist, `${makeSlug(row.make)}/${row.year}/index.html`), "utf8");
  if (!html.includes(displayPort(row.portType))) {
    fail(`Confirmed page ${row.make} ${row.year} is missing port type`);
  }
  if (!html.includes(`(${displayPort(row.portType)})`)) {
    fail(`Confirmed page ${row.make} ${row.year} title is missing port type`);
  }
  if (html.includes("Shopping link not configured")) {
    fail(`Confirmed page ${row.make} ${row.year} shows placeholder affiliate copy`);
  }
}

const sample = await readFile(path.join(dist, "freightliner/2019/index.html"), "utf8");
if (!sample.includes("Black vs. Green 9-Pin")) fail("2019 Freightliner is missing black vs green callout");
if (!sample.includes("Change truck")) fail("Year page is missing Change truck");
if (!sample.includes('"@type":"FAQPage"') || !sample.includes('"@type":"BreadcrumbList"')) {
  fail("Year page is missing FAQ or breadcrumb JSON-LD");
}

const rp = await readFile(path.join(dist, "freightliner/2024/index.html"), "utf8");
if (!rp.includes("RP1226")) fail("2024 Freightliner is missing RP1226 callout");

const olderNine = await readFile(path.join(dist, "freightliner/2018/index.html"), "utf8");
if (!olderNine.includes("RP1226")) fail("2018 Freightliner is missing RP1226 callout");

const portGuide = await readFile(path.join(dist, "ports/9-pin-j1939/index.html"), "utf8");
if (!portGuide.includes('"@type":"HowTo"')) fail("Port guide is missing HowTo JSON-LD");

const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
if (!robots.includes("https://truckportfinder.com/sitemap.xml")) fail("robots.txt does not point to sitemap");

const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const expectedSitemap = 1 + 1 + 4 + 9 + (243 - 13);
if (sitemapUrls.length !== expectedSitemap) {
  fail(`Expected ${expectedSitemap} sitemap URLs, found ${sitemapUrls.length}`);
}
for (const row of unknownRows) {
  const url = `https://truckportfinder.com${yearPath(row.make, row.year)}`;
  if (sitemapUrls.includes(url)) fail(`Sitemap still includes noindex page ${url}`);
}

const htmlFiles = (await walk(dist)).filter((file) => file.endsWith(".html"));
const hrefs = [];
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  if (!html.includes("<title>") || !html.includes('name="description"') || !html.includes('rel="canonical"')) {
    fail(`Missing SEO tags in ${path.relative(dist, file)}`);
  }
  if (!html.includes('property="og:title"') || !html.includes('property="og:image"') || !html.includes('name="twitter:card"')) {
    fail(`Missing social tags in ${path.relative(dist, file)}`);
  }
  if (html.includes("Shopping link not configured")) {
    fail(`Placeholder affiliate copy in ${path.relative(dist, file)}`);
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
