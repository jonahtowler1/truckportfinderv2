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
if (!(await exists("about/index.html"))) fail("Missing about page");
if (!(await exists("privacy/index.html"))) fail("Missing privacy page");
if (!(await exists("disclosure/index.html"))) fail("Missing disclosure page");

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

if (trucks.length !== 280) fail(`Expected 280 dataset rows, found ${trucks.length}`);
if (trucks.some((row) => row.make === "Hino/Isuzu")) fail("Dataset still includes Hino/Isuzu");
if (!trucks.some((row) => row.make === "Hino") || !trucks.some((row) => row.make === "Isuzu")) {
  fail("Dataset is missing Hino or Isuzu");
}
if (trucks.some((row) => row.year < 2000 || row.year > 2027)) fail("Dataset years are outside 2000-2027");
if (MAKE_ORDER.length !== 10) fail(`Expected 10 makes, found ${MAKE_ORDER.length}`);

const homepage = await readFile(path.join(dist, "index.html"), "utf8");
if (!homepage.includes("Light Duty")) fail("Homepage is missing Light Duty");
if (!homepage.includes("Hino") || !homepage.includes("Isuzu")) fail("Homepage is missing Hino or Isuzu");
if (homepage.includes("Hino/Isuzu") || homepage.includes("Hino / Isuzu")) fail("Homepage still shows combined Hino/Isuzu");
if (!homepage.includes("2000–2027")) fail("Homepage is missing the 2000-2027 year range");
if (!homepage.includes("Find my port")) fail("Homepage is missing lookup button");
if (!homepage.includes('"@type":"WebSite"')) fail("Homepage is missing WebSite JSON-LD");
if (!homepage.includes('property="og:image"')) fail("Homepage is missing og:image");

function selectInnerHtml(html, id) {
  const match = html.match(new RegExp(`<select[^>]*id="${id}"[^>]*>([\\s\\S]*?)</select>`));
  return match ? match[1] : "";
}

function optionValues(selectHtml) {
  return [...selectHtml.matchAll(/<option\b([^>]*)>(.*?)<\/option>/g)].map((match) => {
    const value = match[1].match(/\bvalue="([^"]*)"/);
    return { value: value ? value[1] : "", label: match[2], attrs: match[1] };
  });
}

const expectedMakes = [...MAKE_ORDER];
const extraMakes = [...new Set(trucks.map((row) => row.make))]
  .filter((make) => !MAKE_ORDER.includes(make))
  .sort((a, b) => a.localeCompare(b));
expectedMakes.push(...extraMakes);
const expectedYears = [...new Set(trucks.map((row) => row.year))].sort((a, b) => b - a).map(String);

const makeOptions = optionValues(selectInnerHtml(homepage, "make"));
const yearOptions = optionValues(selectInnerHtml(homepage, "year"));
if (!makeOptions[0] || makeOptions[0].value !== "" || !/\bdisabled\b/.test(makeOptions[0].attrs) || !/\bselected\b/.test(makeOptions[0].attrs) || makeOptions[0].label !== "Select make") {
  fail("Homepage make select is missing the disabled Select make placeholder");
}
if (!yearOptions[0] || yearOptions[0].value !== "" || !/\bdisabled\b/.test(yearOptions[0].attrs) || !/\bselected\b/.test(yearOptions[0].attrs) || yearOptions[0].label !== "Select year") {
  fail("Homepage year select is missing the disabled Select year placeholder");
}
const makeValues = makeOptions.slice(1).map((option) => option.value);
const yearValues = yearOptions.slice(1).map((option) => option.value);
if (makeValues.join("|") !== expectedMakes.join("|")) {
  fail(`Homepage make options are ${makeValues.join(", ") || "(empty)"}; expected ${expectedMakes.join(", ")}`);
}
if (yearValues.join("|") !== expectedYears.join("|")) {
  fail(`Homepage year options are ${yearValues.join(", ") || "(empty)"}; expected ${expectedYears.join(", ")}`);
}
if (makeValues.length !== 10) fail(`Expected 10 static make options, found ${makeValues.length}`);
if (yearValues.length !== 28) fail(`Expected 28 static year options, found ${yearValues.length}`);

const lookupJs = await readFile(path.join(dist, "assets/lookup.js"), "utf8");
if (lookupJs.includes("fetch(") || lookupJs.includes("truck-ports.json")) {
  fail("lookup.js still fetches truck-ports.json to populate the dropdowns");
}
const sessionCalls = [...lookupJs.matchAll(/sessionStorage\.(getItem|setItem)\(/g)];
if (!sessionCalls.length) fail("lookup.js no longer reads or writes sessionStorage");
for (const match of sessionCalls) {
  const before = lookupJs.slice(Math.max(0, match.index - 80), match.index);
  if (!/try\s*\{[\s\S]*$/.test(before)) {
    fail("lookup.js sessionStorage calls are not wrapped in try/catch");
    break;
  }
}

const unknownRows = trucks.filter(isUnknown);
if (unknownRows.length !== 0) fail(`Expected 0 unknown rows, found ${unknownRows.length}`);

for (const row of trucks) {
  const html = await readFile(path.join(dist, `${makeSlug(row.make)}/${row.year}/index.html`), "utf8");
  if (!html.includes(displayPort(row.portType))) {
    fail(`Year page ${row.make} ${row.year} is missing port type`);
  }
  if (!html.includes(`(${displayPort(row.portType)})`)) {
    fail(`Year page ${row.make} ${row.year} title is missing port type`);
  }
  if (html.includes('content="noindex, follow"')) {
    fail(`Year page ${row.make} ${row.year} is still noindex`);
  }
  if (html.includes("Shopping link not configured")) {
    fail(`Year page ${row.make} ${row.year} shows placeholder affiliate copy`);
  }
  if (row.verifyPort && (!html.includes('data-pins="6"') || !html.includes('data-pins="9"') || !html.includes('data-pins="16"'))) {
    fail(`Verify-port page ${row.make} ${row.year} is missing the connector cheat sheet`);
  }
  if (row.rp1226 && !html.includes("Also equipped with: 14-Pin RP1226")) {
    fail(`Year page ${row.make} ${row.year} is missing the RP1226 secondary badge`);
  }
  if (row.notes?.length && !html.includes("Model &amp; transition notes") && !html.includes("Model & transition notes")) {
    fail(`Year page ${row.make} ${row.year} is missing model notes`);
  }
  if (row.portType === "9-Pin J1939") {
    if (!html.includes("No adapter needed for most ELDs")) {
      fail(`Year page ${row.make} ${row.year} is missing the most-ELDs adapter badge`);
    }
    if (html.includes("Direct plug-in") || html.includes(">No adapter needed<") || html.includes("No adapter needed</span>")) {
      fail(`Year page ${row.make} ${row.year} still uses the old direct plug-in badge`);
    }
  } else if (row.adapterRequired) {
    if (!html.includes("Adapter needed for 9-pin ELDs")) {
      fail(`Year page ${row.make} ${row.year} is missing the 9-pin ELD adapter badge`);
    }
    if (html.includes(">Adapter needed<") || html.includes("Adapter needed</span>")) {
      fail(`Year page ${row.make} ${row.year} still uses the old Adapter needed badge`);
    }
    if (!html.includes("Most heavy-duty ELDs come with a 9-pin cable")) {
      fail(`Year page ${row.make} ${row.year} is missing the ELD adapter explanation`);
    }
  }
}

const sample = await readFile(path.join(dist, "freightliner/2019/index.html"), "utf8");
if (!sample.includes("Black vs. Green 9-Pin")) fail("2019 Freightliner is missing black vs green callout");
if (!sample.includes("No adapter needed for most ELDs")) fail("2019 Freightliner is missing the most-ELDs adapter badge");
if (!sample.includes("Change truck")) fail("Year page is missing Change truck");
if (!sample.includes('"@type":"FAQPage"') || !sample.includes('"@type":"BreadcrumbList"')) {
  fail("Year page is missing FAQ or breadcrumb JSON-LD");
}

const rp = await readFile(path.join(dist, "freightliner/2024/index.html"), "utf8");
if (!rp.includes("9-Pin J1939")) fail("2024 Freightliner should list 9-pin as the primary diagnostic port");
if (!rp.includes("Also equipped with: 14-Pin RP1226")) fail("2024 Freightliner is missing RP1226 secondary badge");
if (!rp.includes("passenger")) fail("2024 Freightliner is missing Cascadia RP1226 passenger-side location");
if (!rp.includes("Clean Truck Check")) fail("2024 Freightliner is missing the Clean Truck Check note");

const olderNine = await readFile(path.join(dist, "freightliner/2018/index.html"), "utf8");
if (!olderNine.includes("9-Pin J1939")) fail("2018 Freightliner should stay on 9-pin");

const volvo2012 = await readFile(path.join(dist, "volvo/2012/index.html"), "utf8");
if (!volvo2012.includes("9-Pin J1939")) fail("2012 Volvo should be 9-pin J1939");
if (volvo2012.includes("16-Pin OBD-II")) fail("2012 Volvo should not be listed as OBD-II");

const volvo2014 = await readFile(path.join(dist, "volvo/2014/index.html"), "utf8");
if (!volvo2014.includes("16-Pin J1939 (Volvo/Mack)")) fail("2014 Volvo is missing 16-pin J1939");
if (!volvo2014.includes("pins 3 and 11") && !volvo2014.includes("pins 3 &amp; 11")) fail("2014 Volvo is missing the J1939 pin warning");
if (!volvo2014.includes("NOT standard OBD-II") && !volvo2014.includes("not standard OBD-II")) fail("2014 Volvo is missing the not-OBD-II warning");
if (!volvo2014.includes("Adapter needed for 9-pin ELDs")) fail("2014 Volvo is missing the 9-pin ELD adapter badge");
if (!volvo2014.includes("Most heavy-duty ELDs come with a 9-pin cable")) fail("2014 Volvo is missing the ELD adapter explanation");

const mack2010 = await readFile(path.join(dist, "mack/2010/index.html"), "utf8");
if (!mack2010.includes("9-Pin J1939")) fail("2010 Mack should be 9-pin J1939");

if (await exists("hino-isuzu/index.html")) fail("Old hino-isuzu pages should not be generated");
if (!(await exists("hino/2027/index.html"))) fail("Missing 2027 Hino page");
if (!(await exists("isuzu/2027/index.html"))) fail("Missing 2027 Isuzu page");
if (!(await exists("ports/16-pin-j1939/index.html"))) fail("Missing Volvo/Mack 16-pin J1939 guide");

const affiliatesFile = JSON.parse(await readFile(path.join(root, "data/affiliate-links.json"), "utf8"));
if (!affiliatesFile.adapters?.["Volvo/Mack 16-Pin J1939 to 9-Pin"]) fail("Missing Volvo/Mack 16-pin adapter affiliate entry");
if (!affiliatesFile.accessories?.type2Adapter) fail("Missing Type 2 to Type 1 adapter affiliate entry");

const netlify = await readFile(path.join(root, "netlify.toml"), "utf8");
if (!netlify.includes('from = "/trucks/hino-isuzu"') || !netlify.includes('from = "/trucks/hino-isuzu/*"')) {
  fail("netlify.toml is missing the required Hino/Isuzu 301 redirects");
}

const portGuide = await readFile(path.join(dist, "ports/9-pin-j1939/index.html"), "utf8");
if (!portGuide.includes('"@type":"HowTo"')) fail("Port guide is missing HowTo JSON-LD");

const legalPages = [
  {
    rel: "privacy/index.html",
    canonical: "https://truckportfinder.com/privacy/",
    required: [
      "no user accounts",
      "Netlify",
      "Google Analytics",
      "Google Tag Manager",
      "https://policies.google.com/privacy",
      "https://tools.google.com/dlpage/gaoptout",
      "December 31, 2026",
      "Amazon or ELD providers",
      "Privacy questions",
    ],
  },
  {
    rel: "disclosure/index.html",
    canonical: "https://truckportfinder.com/disclosure/",
    required: [
      "As an Amazon Associate I earn from qualifying purchases.",
      "at no extra cost",
      "truck compatibility",
      "does not hardcode product prices",
    ],
  },
  {
    rel: "about/index.html",
    canonical: "https://truckportfinder.com/about/",
    required: [
      "U.S. truck drivers, owner-operators, and diesel mechanics",
      "How to verify a cab port before ordering",
    ],
  },
];

for (const page of legalPages) {
  const html = await readFile(path.join(dist, page.rel), "utf8");
  if (!html.includes(`rel="canonical" href="${page.canonical}"`)) {
    fail(`${page.rel} is missing canonical ${page.canonical}`);
  }
  if (!html.includes('property="og:image" content="https://truckportfinder.com/og.png"')) {
    fail(`${page.rel} is missing og:image`);
  }
  if (!html.includes('"@type":"BreadcrumbList"')) {
    fail(`${page.rel} is missing BreadcrumbList JSON-LD`);
  }
  for (const snippet of page.required) {
    if (!html.toLowerCase().includes(snippet.toLowerCase())) {
      fail(`${page.rel} is missing required copy: ${snippet}`);
    }
  }
}

const privacyHtml = await readFile(path.join(dist, "privacy/index.html"), "utf8");
const siteConfig = JSON.parse(await readFile(path.join(root, "data/site-config.json"), "utf8"));
const configuredEmail = String(siteConfig.contactEmail || "").trim();
if (!configuredEmail) {
  if (privacyHtml.includes("mailto:")) fail("Privacy page shows a mailto link while contactEmail is blank");
  if (!privacyHtml.includes("does not currently list a public contact email")) {
    fail("Privacy page is missing the blank-contact section");
  }
}

const affiliates = JSON.parse(await readFile(path.join(root, "data/affiliate-links.json"), "utf8"));
const affiliateItems = [
  ...Object.values(affiliates.adapters || {}),
  ...Object.values(affiliates.accessories || {}),
  ...(affiliates.eldSolutions || []),
];
const configuredAffiliate = affiliateItems.some((item) => item.url || (item.asin && affiliates.amazonAssociateTag));
if (!configuredAffiliate) {
  const yearHtml = await readFile(path.join(dist, "freightliner/2002/index.html"), "utf8");
  if (yearHtml.includes("Check price on Amazon") || yearHtml.includes("Affiliate link")) {
    fail("Unconfigured affiliate buttons or badges are visible on a year page");
  }
}

const sitemap = await readFile(path.join(dist, "sitemap.xml"), "utf8");
const robots = await readFile(path.join(dist, "robots.txt"), "utf8");
if (!robots.includes("https://truckportfinder.com/sitemap.xml")) fail("robots.txt does not point to sitemap");

const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const expectedSitemap = 1 + 1 + 5 + 10 + 280 + 3;
if (sitemapUrls.length !== expectedSitemap) {
  fail(`Expected ${expectedSitemap} sitemap URLs, found ${sitemapUrls.length}`);
}
for (const pathName of ["/about/", "/privacy/", "/disclosure/"]) {
  const url = `https://truckportfinder.com${pathName}`;
  if (!sitemapUrls.includes(url)) fail(`Sitemap is missing ${url}`);
}
if (sitemapUrls.some((url) => url.includes("/hino-isuzu"))) fail("Sitemap still lists hino-isuzu");
if (!sitemapUrls.includes("https://truckportfinder.com/hino/")) fail("Sitemap is missing /hino/");
if (!sitemapUrls.includes("https://truckportfinder.com/isuzu/")) fail("Sitemap is missing /isuzu/");
if (!sitemapUrls.includes("https://truckportfinder.com/freightliner/2027/")) fail("Sitemap is missing 2027 year pages");

const htmlFiles = (await walk(dist)).filter((file) => file.endsWith(".html"));
const hrefs = [];
for (const file of htmlFiles) {
  const html = await readFile(file, "utf8");
  if (!html.includes("<title>") || !html.includes('name="description"') || !html.includes('rel="canonical"')) {
    fail(`Missing SEO tags in ${path.relative(dist, file)}`);
  }
  if (!html.includes("GTM-KQXD2SP9") || !html.includes("<!-- Google Tag Manager -->") || !html.includes("<!-- Google Tag Manager (noscript) -->")) {
    fail(`Missing Google Tag Manager snippets in ${path.relative(dist, file)}`);
  }
  if (html.includes("gtag/js") || html.includes("googletagmanager.com/gtag/js")) {
    fail(`Unexpected gtag.js snippet in ${path.relative(dist, file)}`);
  }
  if (!html.includes('property="og:title"') || !html.includes('property="og:image"') || !html.includes('name="twitter:card"')) {
    fail(`Missing social tags in ${path.relative(dist, file)}`);
  }
  if (html.includes("Shopping link not configured")) {
    fail(`Placeholder affiliate copy in ${path.relative(dist, file)}`);
  }
  if (!html.includes('href="/about/"') || !html.includes('href="/privacy/"') || !html.includes('href="/disclosure/"')) {
    fail(`Missing legal footer links in ${path.relative(dist, file)}`);
  }
  const footer = html.match(/<footer[\s\S]*?<\/footer>/);
  if (footer && footer[0].includes("As an Amazon Associate I earn from qualifying purchases.")) {
    fail(`Footer still includes the Amazon Associate statement in ${path.relative(dist, file)}`);
  }
  if (/\[(?:TO BE CONFIRMED|EMAIL|CONTACT)[^\]]*\]/i.test(html)) {
    fail(`Placeholder brackets in ${path.relative(dist, file)}`);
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
