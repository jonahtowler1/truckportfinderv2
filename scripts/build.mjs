import { mkdir, readFile, writeFile, cp, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SITE_NAME,
  SITE_URL,
  MAKE_ORDER,
  PORTS,
  escapeHtml,
  makeSlug,
  displayMake,
  displayPort,
  displayAdapter,
  indefiniteArticle,
  isUnknown,
  canonical,
  yearPath,
  makePath,
  portPath,
  affiliateHref,
  affiliateEnabled,
  lookForCopy,
  groupTransitions,
  pinDiagram,
} from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const trucks = JSON.parse(await readFile(path.join(root, "data/truck-ports.json"), "utf8"));
const affiliates = JSON.parse(await readFile(path.join(root, "data/affiliate-links.json"), "utf8"));
const showDisclosure = affiliateEnabled(affiliates);

function sortMakes(makes) {
  return [...makes].sort((a, b) => {
    const ai = MAKE_ORDER.indexOf(a);
    const bi = MAKE_ORDER.indexOf(b);
    if (ai === -1 && bi === -1) return displayMake(a).localeCompare(displayMake(b));
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });
}

const makes = sortMakes([...new Set(trucks.map((row) => row.make))]);
const byMake = Object.fromEntries(
  makes.map((make) => [make, trucks.filter((row) => row.make === make).sort((a, b) => a.year - b.year)])
);

async function writePage(relPath, html) {
  const filePath = path.join(dist, relPath);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, html);
}

function layout({ title, description, path: pagePath, body, extraHead = "", scripts = "" }) {
  const url = canonical(pagePath);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE_NAME}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${url}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/site.css">
  ${extraHead}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap header-inner">
      <a class="logo" href="/">
        <img src="/favicon.svg" alt="" width="28" height="28">
        Truck Port Finder
      </a>
      <nav class="nav" aria-label="Primary">
        <a href="/">Lookup</a>
        <a href="/ports/">Port guides</a>
        <a href="/#makes">Makes</a>
      </nav>
    </div>
  </header>
  <main id="main">
    ${body}
  </main>
  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-links">
        <a href="/">Home</a>
        <a href="/ports/">Port guides</a>
        ${makes.map((make) => `<a href="${makePath(make)}">${escapeHtml(displayMake(make))}</a>`).join("")}
      </div>
      <p>Truck Port Finder helps drivers and mechanics identify a truck diagnostic port by make and year. Always confirm the connector in the cab before buying an adapter.</p>
      ${showDisclosure ? `<p class="disclosure">${escapeHtml(affiliates.disclosure)}</p>` : ""}
      <p>© 2026 Truck Port Finder</p>
    </div>
  </footer>
  ${scripts}
</body>
</html>
`;
}

function adapterCard(row) {
  if (!row.adapterRequired || !row.recommendedAdapter) return "";
  const item = affiliates.adapters?.[row.recommendedAdapter];
  const href = affiliateHref(item, affiliates);
  const label = item?.label || row.recommendedAdapter;
  const summary = item?.summary || `Most modern ELDs need a ${row.recommendedAdapter} adapter for this port.`;
  const action = href
    ? `<a class="button" href="${escapeHtml(href)}" rel="nofollow sponsored noopener noreferrer" target="_blank">View recommended adapter</a>`
    : `<p class="placeholder"><!-- Affiliate URL is blank in data/affiliate-links.json. Add a URL or ASIN to show a buy button. -->Shopping link not configured yet. Search for “${escapeHtml(item?.searchQuery || row.recommendedAdapter)}” when you are ready to buy.</p>`;

  const eld = (affiliates.eldSolutions || [])
    .map((solution) => {
      const eldHref = affiliateHref(solution, affiliates);
      const eldAction = eldHref
        ? ` <a href="${escapeHtml(eldHref)}" rel="nofollow sponsored noopener noreferrer" target="_blank">View option</a>`
        : "";
      return `<li><strong>${escapeHtml(solution.label)}</strong> — ${escapeHtml(solution.summary)}${eldAction}</li>`;
    })
    .join("");

  return `
    <aside class="adapter-card">
      <h2>Recommended adapter</h2>
      <p><strong>${escapeHtml(label)}</strong> — ${escapeHtml(summary)}</p>
      ${action}
      ${eld ? `<ul class="prose">${eld}</ul>` : ""}
    </aside>
  `;
}

function homepage() {
  const makeCards = makes
    .map((make) => {
      const rows = byMake[make];
      return `<a href="${makePath(make)}">${escapeHtml(displayMake(make))}<span>${rows[0].year}–${rows[rows.length - 1].year} diagnostic ports</span></a>`;
    })
    .join("");

  const guideCards = Object.values(PORTS)
    .map((port) => `<a href="/ports/${port.slug}/">${escapeHtml(port.name)}<span>${port.pins}-pin connector guide</span></a>`)
    .join("");

  const body = `
    <section class="hero">
      <div class="wrap">
        <p class="eyebrow">Make + year lookup</p>
        <h1>Find your truck’s diagnostic port</h1>
        <p class="lede">Choose a make and year to see the connector, pin count, and whether an ELD adapter is needed. Built for a phone in the cab or the shop.</p>
        <form class="lookup card" id="lookup-form">
          <div class="lookup-grid">
            <div>
              <label for="make">Make</label>
              <select id="make" name="make">
                <option value="">Select make</option>
              </select>
            </div>
            <div>
              <label for="year">Year</label>
              <select id="year" name="year">
                <option value="">Select year</option>
              </select>
            </div>
            <div class="lookup-actions">
              <button type="submit">Find my port</button>
            </div>
          </div>
          <div id="result" aria-live="polite"></div>
        </form>
      </div>
    </section>
    <section class="section" id="makes">
      <div class="wrap">
        <h2>Supported manufacturers</h2>
        <p>Every make below has year-by-year pages from 2000 through 2026.</p>
        <div class="make-grid">${makeCards}</div>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <h2>Port guides</h2>
        <p>If the year is unconfirmed, or you want to double-check the connector, use these visual guides.</p>
        <div class="guide-grid">${guideCards}</div>
      </div>
    </section>
  `;

  return layout({
    title: "Truck Diagnostic Port Finder by Make and Year | Truck Port Finder",
    description:
      "Look up a truck diagnostic port by make and year. See whether you need a 6-pin, 14-pin, or OBD-II ELD adapter, or if the truck already has a 9-pin J1939 port.",
    path: "/",
    body,
    scripts: `<script src="/assets/lookup.js" defer></script>`,
  });
}

function makePage(make) {
  const rows = byMake[make];
  const groups = groupTransitions(rows);
  const overview = groups
    .map((group) => {
      const years = group.start === group.end ? `${group.start}` : `${group.start}–${group.end}`;
      if (isUnknown(group.rows[0])) {
        return `<li><strong>${years}:</strong> port not confirmed yet. Check the connector in the cab and use the <a href="/ports/">port guides</a>.</li>`;
      }
      const adapter = group.adapterRequired
        ? `ELD adapter: ${escapeHtml(displayAdapter(group.recommendedAdapter))}.`
        : "Most ELDs can plug in directly.";
      return `<li><strong>${years}:</strong> ${escapeHtml(displayPort(group.portType))}. ${adapter}</li>`;
    })
    .join("");

  const tableRows = rows
    .map((row) => {
      const adapter = isUnknown(row)
        ? "Confirm in cab"
        : row.adapterRequired
          ? escapeHtml(displayAdapter(row.recommendedAdapter))
          : "None";
      return `<tr>
        <td><a href="${yearPath(make, row.year)}">${row.year}</a></td>
        <td>${escapeHtml(displayPort(row.portType))}</td>
        <td>${row.pins ?? "Unknown"}</td>
        <td>${adapter}</td>
      </tr>`;
    })
    .join("");

  const body = `
    <div class="wrap page">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>${escapeHtml(displayMake(make))}</span></nav>
      <p class="eyebrow">Make hub</p>
      <h1>${escapeHtml(displayMake(make))} diagnostic ports, 2000–2026</h1>
      <p class="lede">Year-by-year diagnostic connector information for ${escapeHtml(displayMake(make))} trucks, including ELD adapter notes.</p>
      <div class="prose">
        <h2>Port transitions</h2>
        <ul>${overview}</ul>
      </div>
      <h2 style="margin-top:28px">Year table</h2>
      <table class="year-table">
        <thead>
          <tr><th>Year</th><th>Port</th><th>Pins</th><th>Adapter</th></tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  `;

  return layout({
    title: `${displayMake(make)} Diagnostic Port by Year | Truck Port Finder`,
    description: `See the ${displayMake(make)} diagnostic port for every model year from 2000 to 2026, including 6-pin, 9-pin, 14-pin, and OBD-II ELD adapter notes.`,
    path: makePath(make),
    body,
  });
}

function yearPage(row) {
  const makeRows = byMake[row.make];
  const index = makeRows.findIndex((item) => item.year === row.year);
  const prev = makeRows[index - 1];
  const next = makeRows[index + 1];
  const unknown = isUnknown(row);
  const makeName = displayMake(row.make);
  const portLabel = displayPort(row.portType);

  let statusTag = `<div class="tag ok">No adapter needed</div>`;
  let note = `<div class="note ok"><strong>No adapter needed</strong><p>This truck uses a standard 9-pin J1939 diagnostic connector. Most ELDs can plug in directly after you confirm the port in the cab.</p></div>`;
  if (unknown) {
    statusTag = `<div class="tag unknown">Check the cab</div>`;
    note = `<div class="note unknown"><strong>Port not confirmed yet</strong><p>The diagnostic port for this ${escapeHtml(makeName)} year is not confirmed yet. Visually check the connector in the cab, count the pins, and compare it with the <a href="/ports/">port visual and pin guide</a>.</p></div>`;
  } else if (row.adapterRequired) {
    statusTag = `<div class="tag warn">Adapter needed</div>`;
    note = `<div class="note warn"><strong>Adapter needed</strong><p>This truck uses ${indefiniteArticle(portLabel)} ${escapeHtml(portLabel)} connector. Most modern ELDs, telematics systems, and scan tools need ${indefiniteArticle(displayAdapter(row.recommendedAdapter))} <strong>${escapeHtml(displayAdapter(row.recommendedAdapter))}</strong> adapter.</p></div>`;
  }

  const title = unknown
    ? `${row.year} ${makeName} Diagnostic Port: Not Confirmed Yet | Truck Port Finder`
    : `${row.year} ${makeName} Diagnostic Port & ELD Adapter | Truck Port Finder`;
  const description = unknown
    ? `The ${row.year} ${makeName} diagnostic port is not confirmed yet. Check the connector in the cab and compare it with the truck port pin guides.`
    : `The ${row.year} ${makeName} uses ${indefiniteArticle(portLabel)} ${portLabel} diagnostic port${row.adapterRequired ? ` and typically needs ${indefiniteArticle(displayAdapter(row.recommendedAdapter))} ${displayAdapter(row.recommendedAdapter)} ELD adapter` : " and usually does not need an ELD adapter"}.`;

  const body = `
    <div class="wrap page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a href="/">Home</a> /
        <a href="${makePath(row.make)}">${escapeHtml(makeName)}</a> /
        <span>${row.year}</span>
      </nav>
      <article class="card result-card">
        <div class="result-top">
          <div>
            <p class="eyebrow">${escapeHtml(makeName)} · ${row.year}</p>
            <h1>${row.year} ${escapeHtml(makeName)} diagnostic port</h1>
            <p class="truck-subtitle">${unknown ? "Confirm the connector in the cab" : `${escapeHtml(portLabel)} connector`}</p>
          </div>
          ${statusTag}
        </div>
        <div class="detail-row"><span>Port type</span><strong>${escapeHtml(portLabel)}</strong></div>
        <div class="detail-row"><span>Pin count</span><strong>${row.pins ?? "Unknown"}</strong></div>
        <div class="detail-row"><span>ELD adapter</span><strong>${unknown ? "Confirm after visual check" : row.adapterRequired ? escapeHtml(displayAdapter(row.recommendedAdapter)) : "None"}</strong></div>
        ${note}
        <div class="prose">
          <h2>What to look for in the cab</h2>
          <p>${escapeHtml(lookForCopy(row))}</p>
        </div>
        ${unknown || !row.adapterRequired ? "" : adapterCard(row)}
        <p style="margin-top:18px">
          ${unknown ? `<a href="/ports/">Open the port visual and pin guides</a>` : `<a href="${portPath(row.portType)}">How to spot a ${escapeHtml(portLabel)} connector</a>`}
          · <a href="${makePath(row.make)}">All ${escapeHtml(makeName)} years</a>
        </p>
      </article>
      <nav class="adjacent" aria-label="Adjacent years">
        ${prev ? `<a href="${yearPath(row.make, prev.year)}">← ${prev.year} ${escapeHtml(makeName)}</a>` : "<span></span>"}
        ${next ? `<a href="${yearPath(row.make, next.year)}">${next.year} ${escapeHtml(makeName)} →</a>` : "<span></span>"}
      </nav>
    </div>
  `;

  return layout({
    title,
    description,
    path: yearPath(row.make, row.year),
    body,
  });
}

function portsIndex() {
  const cards = Object.values(PORTS)
    .map((port) => `<a href="/ports/${port.slug}/">${escapeHtml(port.name)}<span>${escapeHtml(port.description)}</span></a>`)
    .join("");

  const body = `
    <div class="wrap page">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>Port guides</span></nav>
      <p class="eyebrow">Visual and pin guide</p>
      <h1>Truck diagnostic port guides</h1>
      <p class="lede">Use these guides to identify the connector in the cab, especially when a make and year is still unconfirmed.</p>
      <div class="guide-grid">${cards}</div>
    </div>
  `;

  return layout({
    title: "Truck Diagnostic Port Guides: 9-Pin, 6-Pin, 14-Pin, OBD-II | Truck Port Finder",
    description:
      "Visual guides for 9-pin J1939, 6-pin J1708, 14-pin, and OBD-II truck diagnostic ports, including which ELD adapter is typically needed.",
    path: "/ports/",
    body,
  });
}

function portPage(portType) {
  const port = PORTS[portType];
  const matching = trucks.filter((row) => row.portType === portType);
  const makesUsing = sortMakes([...new Set(matching.map((row) => row.make))]);
  const copy = {
    "9-Pin J1939": {
      spot: "A 9-pin J1939 port is a round connector with nine pins. On many heavy-duty trucks it sits under the dash, often on the driver's side. Count the pins: nine pins in a circular plug is the usual giveaway.",
      adapter: "Most ELDs and scan tools are built for this 9-pin port, so an adapter is usually not needed. Still confirm the connector in the cab, because some model years use a different plug.",
    },
    "6-Pin J1708": {
      spot: "A 6-pin J1708 port is a round connector with six pins. It is common on many older heavy-duty trucks. If you count six pins, you are not looking at the modern 9-pin plug.",
      adapter: "Most modern ELDs expect a 9-pin connection, so a 6-pin to 9-pin adapter is typically required.",
    },
    "14-Pin": {
      spot: "A 14-pin diagnostic port is a larger round connector with fourteen pins. It shows up on many newer heavy-duty trucks. Count carefully: 14 pins is easy to mix up with a 9-pin plug at a glance.",
      adapter: "If your ELD or scan tool uses a 9-pin cable, you typically need a 14-pin to 9-pin adapter.",
    },
    OBDII: {
      spot: "An OBD-II port is a trapezoid 16-pin connector, the same family of plug used on passenger cars. It is common on light-duty trucks and on some medium-duty and vocational models.",
      adapter: "Most 9-pin ELDs need an OBD-II to 9-pin adapter to connect to this port.",
    },
  }[portType];

  const sampleRows = makesUsing
    .flatMap((make) => {
      const rows = matching.filter((row) => row.make === make);
      const picks = [rows[0], rows[Math.floor(rows.length / 2)], rows[rows.length - 1]].filter(Boolean);
      return [...new Map(picks.map((row) => [`${row.make}-${row.year}`, row])).values()];
    })
    .map((row) => `<li><a href="${yearPath(row.make, row.year)}">${row.year} ${escapeHtml(displayMake(row.make))}</a></li>`)
    .join("");

  const fakeRow = {
    adapterRequired: port.adapterRequired,
    recommendedAdapter: port.recommendedAdapter,
  };

  const body = `
    <div class="wrap page">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/ports/">Port guides</a> / <span>${escapeHtml(port.name)}</span></nav>
      <p class="eyebrow">${port.pins}-pin connector</p>
      <h1>${escapeHtml(port.name)} diagnostic port</h1>
      <p class="lede">${escapeHtml(port.description)}</p>
      <figure class="pin-figure">
        ${pinDiagram(port.slug)}
        <figcaption>Simple pin layout for a ${escapeHtml(port.shortName)} connector. Use it as a counting aid in the cab.</figcaption>
      </figure>
      <div class="prose">
        <h2>How to spot it</h2>
        <p>${escapeHtml(copy.spot)}</p>
        <h2>ELD adapter</h2>
        <p>${escapeHtml(copy.adapter)}</p>
        <h2>Trucks that commonly use it</h2>
        <p>In this site’s dataset, the ${escapeHtml(port.shortName)} port appears on ${makesUsing.map((make) => escapeHtml(displayMake(make))).join(", ")}.</p>
        <ul>${sampleRows}</ul>
        <p><a href="/">Look up a specific make and year</a></p>
      </div>
      ${port.adapterRequired ? adapterCard(fakeRow) : ""}
    </div>
  `;

  return layout({
    title: `${port.title} | Truck Port Finder`,
    description: port.description,
    path: `/ports/${port.slug}/`,
    body,
  });
}

function notFound() {
  return layout({
    title: "Page not found | Truck Port Finder",
    description: "That Truck Port Finder page could not be found. Use the make and year lookup or browse the port guides.",
    path: "/404.html",
    body: `
      <div class="wrap page">
        <h1>Page not found</h1>
        <p class="lede">That page is not in the lookup. Start from the homepage or open a port guide.</p>
        <p style="margin-top:18px"><a class="button" href="/">Back to lookup</a></p>
      </div>
    `,
  });
}

function sitemap(urls) {
  const body = urls
    .map((url) => `  <url><loc>${url}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await mkdir(path.join(dist, "assets"), { recursive: true });
await mkdir(path.join(dist, "data"), { recursive: true });

await cp(path.join(root, "src/css/site.css"), path.join(dist, "assets/site.css"));
await cp(path.join(root, "src/js/lookup.js"), path.join(dist, "assets/lookup.js"));
await cp(path.join(root, "src/favicon.svg"), path.join(dist, "favicon.svg"));
await cp(path.join(root, "data/truck-ports.json"), path.join(dist, "data/truck-ports.json"));
await cp(path.join(root, "data/affiliate-links.json"), path.join(dist, "data/affiliate-links.json"));

const urls = [canonical("/")];

await writePage("index.html", homepage());
await writePage("404.html", notFound());
await writePage("ports/index.html", portsIndex());
urls.push(canonical("/ports/"));

for (const portType of Object.keys(PORTS)) {
  const port = PORTS[portType];
  await writePage(`ports/${port.slug}/index.html`, portPage(portType));
  urls.push(canonical(`/ports/${port.slug}/`));
}

for (const make of makes) {
  await writePage(`${makeSlug(make)}/index.html`, makePage(make));
  urls.push(canonical(makePath(make)));
  for (const row of byMake[make]) {
    await writePage(`${makeSlug(make)}/${row.year}/index.html`, yearPage(row));
    urls.push(canonical(yearPath(make, row.year)));
  }
}

await writeFile(path.join(dist, "sitemap.xml"), sitemap(urls));
await writeFile(
  path.join(dist, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`
);

console.log(`Built ${urls.length} sitemap URLs into dist/`);
