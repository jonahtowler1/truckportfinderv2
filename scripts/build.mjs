import { mkdir, readFile, writeFile, cp, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SITE_NAME,
  SITE_URL,
  OG_IMAGE,
  MAKE_ORDER,
  HEAVY_MAKES,
  PORTS,
  escapeHtml,
  makeSlug,
  displayMake,
  displayPort,
  displayAdapter,
  isUnknown,
  canonical,
  yearPath,
  makePath,
  portPath,
  affiliateHref,
  affiliateEnabled,
  groupTransitions,
  eraLabel,
  cabCopy,
  yearFaqs,
  makeFaqs,
  portFaqs,
  jsonLd,
} from "./site.mjs";
import { loadArt, icon } from "./art.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const trucks = JSON.parse(await readFile(path.join(root, "data/truck-ports.json"), "utf8"));
const affiliates = JSON.parse(await readFile(path.join(root, "data/affiliate-links.json"), "utf8"));
const art = await loadArt(root);
const showDisclosure = affiliateEnabled(affiliates);

function sortMakes(makes) {
  return [...makes].sort((a, b) => MAKE_ORDER.indexOf(a) - MAKE_ORDER.indexOf(b));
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

function face(portType) {
  const port = PORTS[portType];
  return port ? art[port.art] : "";
}

function buyButton(item, label = "Check price on Amazon") {
  const href = affiliateHref(item, affiliates);
  if (!href) return "";
  return `<a class="action" rel="sponsored noopener" target="_blank" href="${escapeHtml(href)}">${escapeHtml(label)} ${icon("right")}</a>`;
}

function disclosure() {
  return showDisclosure ? `<p class="disclosure">${escapeHtml(affiliates.disclosure)}</p>` : "";
}

function faqBlock(faqs) {
  return `<section class="card questions"><h2>Common questions</h2>${faqs
    .map(([q, a]) => `<details><summary>${escapeHtml(q)}${icon("plus")}</summary><p>${escapeHtml(a)}</p></details>`)
    .join("")}</section>`;
}

function faqJson(faqs) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

function crumbs(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonical(item.path),
    })),
  };
}

function layout({ title, description, path: pagePath, body, extraHead = "", scripts = "", robots = "index, follow" }) {
  const url = canonical(pagePath);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#1B242C">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${robots}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE_NAME}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${OG_IMAGE}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${OG_IMAGE}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/site.css">
  ${extraHead}
</head>
<body id="top">
  <a class="skip-link" href="#main">Skip to content</a>
  <header>
    <nav class="wrap" aria-label="Main">
      <a href="/" class="brand">${art.mark}Truck Port Finder</a>
      <a class="guidelink" href="/ports/">${icon("book")}Port Guides</a>
    </nav>
  </header>
  <main class="wrap" id="main">
    ${body}
  </main>
  <footer class="wrap">
    <span>Truck Port Finder</span>
    <a href="#top">Back to top ${icon("up")}</a>
  </footer>
  ${showDisclosure ? `<div class="wrap"><p class="disclosure">${escapeHtml(affiliates.disclosure)}</p></div>` : ""}
  ${scripts}
</body>
</html>
`;
}

function stepper(row) {
  const rows = byMake[row.make];
  const index = rows.findIndex((item) => item.year === row.year);
  const prev = rows[index - 1];
  const next = rows[index + 1];
  const prevHtml = prev
    ? `<a aria-label="View ${prev.year} ${displayMake(row.make)}" href="${yearPath(row.make, prev.year)}">${icon("left")}${prev.year}</a>`
    : `<span aria-disabled="true">${icon("left")}</span>`;
  const nextHtml = next
    ? `<a aria-label="View ${next.year} ${displayMake(row.make)}" href="${yearPath(row.make, next.year)}">${next.year}${icon("right")}</a>`
    : `<span aria-disabled="true">${icon("right")}</span>`;
  return `<div class="stepper" role="group" aria-label="Change year">${prevHtml}<i></i>${nextHtml}</div>`;
}

function adapterCard(portType) {
  const port = PORTS[portType];
  if (!port?.adapterRequired) return "";
  const item = affiliates.adapters?.[port.recommendedAdapter];
  const notes = {
    "6-Pin J1708": ["Check for a round 6-pin socket.", "Check that your ELD supports J1708. The cable only changes the plug."],
    "14-Pin": ["Look for two rows of seven positions.", "Confirm the RP1226 harness and data bus with your ELD provider."],
    OBDII: ["Check for two rows of eight positions.", "Confirm your ELD supports this truck’s protocol before choosing a cable."],
  }[portType];
  const cable = portType === "6-Pin J1708" ? art["cable-round"] : art["cable-square"];
  return `<section class="card hardware">
    <div class="row"><div><div class="eyebrow">Recommended adapter</div><h2>${escapeHtml(port.name)} → 9-Pin ELD</h2></div>${cable}</div>
    <ul class="notes">${notes.map((text) => `<li>${icon("check")}${escapeHtml(text)}</li>`).join("")}</ul>
    ${buyButton(item)}
    ${disclosure()}
  </section>`;
}

function colorCard(year) {
  if (year >= 2015) {
    return `<section class="card comparison"><h2>Black vs. Green 9-Pin</h2>
      <div class="type"><i class="swatch"></i><p><strong>Black · Type 1</strong><br>Accepts a black or green plug.</p></div>
      <div class="type"><i class="swatch green"></i><p><strong>Green · Type 2</strong><br>Requires a green plug. A black plug won’t fit.</p></div>
    </section>`;
  }
  return `<section class="card comparison"><h2>Check the plug color</h2><p>Black sockets accept black or green plugs. A green socket needs a green Type 2 plug.</p></section>`;
}

function helpfulCard() {
  const splitter = affiliates.accessories?.ySplitter;
  const reader = affiliates.accessories?.codeReader;
  const eld = affiliates.eldSolutions?.[0];
  const splitterHref = affiliateHref(splitter, affiliates);
  const readerHref = affiliateHref(reader, affiliates);
  const eldHref = affiliateHref(eld, affiliates);
  return `<section class="card assist">
    <h2>Helpful in the cab</h2>
    <div class="row"><div><h3>${escapeHtml(splitter?.label || "9-pin Y-splitter")}</h3><p>${escapeHtml(splitter?.summary || "")}</p></div>${art["cable-y"]}</div>
    ${splitterHref ? `<a class="inline" href="${escapeHtml(splitterHref)}" rel="sponsored noopener" target="_blank">View 9-pin Y-splitter ${icon("right")}</a>` : ""}
    ${readerHref ? `<a class="inline" href="${escapeHtml(readerHref)}" rel="sponsored noopener" target="_blank">${escapeHtml(reader.label)} ${icon("right")}</a>` : ""}
    ${eldHref ? `<a class="inline" href="${escapeHtml(eldHref)}" rel="noopener" target="_blank">${escapeHtml(eld.label)} ${icon("right")}</a>` : `<p class="inline">${escapeHtml(eld?.label || "Need an ELD for this truck?")}</p>`}
    ${disclosure()}
  </section>`;
}

function rp1226Note(row) {
  if (row.portType === "14-Pin") {
    return `<section class="card info rp1226-note"><h2>RP1226 connector</h2><p>This 14-pin port is the RP1226 accessory connector used on many newer heavy trucks. Some models also keep a separate 9-pin service port. Confirm the harness your ELD provider recommends.</p><p><a class="inline" href="/ports/14-pin/">Open the 14-pin RP1226 guide ${icon("right")}</a></p></section>`;
  }
  if (HEAVY_MAKES.has(row.make) && row.year >= 2018) {
    return `<section class="card info rp1226-note"><h2>RP1226 on 2018+ trucks</h2><p>Some 2018 and newer heavy trucks also have a 14-pin RP1226 accessory connector, even when this year is listed with another diagnostic port. If you see two rows of seven, check the <a href="/ports/14-pin/">RP1226 guide</a>.</p></section>`;
  }
  return "";
}

function yearNote(row) {
  const groups = groupTransitions(byMake[row.make]);
  const index = groups.findIndex((group) => row.year >= group.start && row.year <= group.end);
  const current = groups[index];
  const prev = groups[index - 1];
  const next = groups[index + 1];
  const make = displayMake(row.make);
  if (isUnknown(row) && next) {
    return `Our ${make} guide lists ${displayPort(next.portType)} from <a href="${yearPath(row.make, next.start)}">${next.start}</a>. Check the socket on trucks built near that change.`;
  }
  if (row.portType === "14-Pin") {
    return `Our guide lists RP1226 from ${current.start}. Some earlier models also have it, and a separate 9-pin service port may still be present.`;
  }
  if (prev && next) {
    return `Our guide lists ${displayPort(row.portType)} from <a href="${yearPath(row.make, current.start)}">${current.start}</a>, following the ${displayPort(prev.portType)} years. The next change is <a href="${yearPath(row.make, next.start)}">${displayPort(next.portType)} in ${next.start}</a>.`;
  }
  if (prev) {
    return `Our guide lists ${displayPort(row.portType)} from <a href="${yearPath(row.make, current.start)}">${current.start}</a>, following the ${displayPort(prev.portType)} port. Model and build date can affect fit.`;
  }
  if (next) {
    return `Our ${make} guide switches to <a href="${yearPath(row.make, next.start)}">${displayPort(next.portType)} in ${next.start}</a>. Check the socket on trucks built near that change.`;
  }
  return "Confirm the socket and your ELD provider’s vehicle list before ordering a cable.";
}

function answerCard(row, { matched = false, portType = row.portType } = {}) {
  const port = PORTS[portType];
  const direct = portType === "9-Pin J1939";
  const location = matched ? "Matched to the connector you selected" : cabCopy(row.make, portType).short;
  return `<section class="card answer"><div class="row"><div class="face">${face(portType)}</div><div>
    <h2>${escapeHtml(port.name)}</h2>
    <span class="badge ${direct ? "direct" : ""}">${icon(direct ? "check" : "plug")}${direct ? `<span>Direct plug-in<span class="dot"> · </span><span class="noadapter">No adapter needed</span></span>` : "Adapter needed"}</span>
  </div></div>
  <div class="location">${icon(matched ? "check" : "pin")}${escapeHtml(location)}</div></section>`;
}

function knownPanels(row, { matched = false, portType = row.portType, includeFaq = true } = {}) {
  const faqs = yearFaqs({ ...row, portType, adapterRequired: PORTS[portType]?.adapterRequired ?? row.adapterRequired });
  const cab = cabCopy(row.make, portType);
  const showCabArt = portType !== "14-Pin" && ["Freightliner", "Peterbilt", "Kenworth", "International", "Western Star"].includes(row.make);
  return `<div class="resultgrid">
    <div class="stack">
      ${answerCard(row, { matched, portType })}
      ${portType === "9-Pin J1939" ? `${colorCard(row.year)}${helpfulCard()}` : adapterCard(portType)}
      ${rp1226Note({ ...row, portType })}
    </div>
    <div class="secondary">
      <section class="card info"><h2>Where to look in the cab</h2>${showCabArt ? `<div class="cabart">${art.cab}</div>` : ""}<p>${escapeHtml(cab.long)}</p>
        ${matched ? "" : `<div class="transition"><h3>Model year changes</h3><p>${yearNote(row)}</p></div>`}
      </section>
      ${includeFaq ? faqBlock(faqs) : ""}
    </div>
  </div>`;
}

function homepage() {
  const makeBlocks = makes.map((make) => {
    const groups = groupTransitions(byMake[make]);
    const years = [...byMake[make]].sort((a, b) => b.year - a.year)
      .map((row) => `<a href="${yearPath(make, row.year)}" aria-label="${row.year} ${displayMake(make)}">${row.year}</a>`)
      .join("");
    return `<details><summary><strong>${escapeHtml(displayMake(make))}</strong><span class="eras">${groups.map((group) => `<span>${escapeHtml(eraLabel(group))}</span>`).join("")}</span>${icon("down")}</summary>
      <div class="years">${years}</div>
      <p style="padding:0 15px 16px"><a class="make-link" href="${makePath(make)}">Open the ${escapeHtml(displayMake(make))} guide</a></p>
    </details>`;
  }).join("");

  const guides = ["6-Pin J1708", "9-Pin J1939", "14-Pin", "OBDII"].map((portType) => {
    const port = PORTS[portType];
    return `<a class="guide card" href="/ports/${port.slug}/">${art[port.art]}<span><strong>${escapeHtml(port.name)}</strong><small>${escapeHtml(port.shape)}</small></span>${icon("right")}</a>`;
  }).join("");

  const body = `
    <div class="hero"><div><h1>Find your truck’s<br>diagnostic port</h1><p>Check your port type and see if your ELD needs an adapter.</p></div>${art.tractor}</div>
    <form class="card lookup" id="lookup-form" aria-label="Truck lookup">
      <div class="fields">
        <label>Make<span class="select"><select required name="make" id="make"><option value="" disabled selected>Select make</option></select>${icon("down")}</span></label>
        <label>Year<span class="select"><select required name="year" id="year"><option value="" disabled selected>Select year</option></select>${icon("down")}</span></label>
        <button class="action find" type="submit">${icon("search")}Find my port</button>
      </div>
    </form>
    <div class="quick"><span class="micro">Quick picks</span><div class="chips">
      <a href="/freightliner/2019/">2019 Freightliner</a>
      <a href="/freightliner/2024/">2024 Freightliner</a>
      <a href="/volvo/2015/">2015 Volvo</a>
      <a href="/freightliner/2002/">2002 Freightliner</a>
    </div></div>
    <div class="columns">
      <section>
        <div class="sectiontitle"><h2>Browse by make</h2><span>2000–2026</span></div>
        <div class="card makes">${makeBlocks}</div>
      </section>
      <section class="guides" id="guides">
        <div class="sectiontitle"><h2>Port guides</h2></div>
        <div class="guidegrid">${guides}</div>
      </section>
    </div>
  `;

  return layout({
    title: "Truck Diagnostic Port Finder by Make and Year | Truck Port Finder",
    description: "Look up a truck diagnostic port by make and year. See whether you need a 6-pin, 14-pin RP1226, or OBD-II ELD cable, or if the truck already has a 9-pin J1939 port.",
    path: "/",
    body,
    extraHead: jsonLd({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
      description: "Find a truck diagnostic port by make and year.",
    }),
    scripts: `<script src="/assets/lookup.js" defer></script>`,
  });
}

function makePage(make) {
  const rows = byMake[make];
  const groups = groupTransitions(rows);
  const faqs = makeFaqs(make, groups);
  const pills = [...rows].sort((a, b) => b.year - a.year)
    .map((row) => `<a href="${yearPath(make, row.year)}">${row.year}</a>`)
    .join("");
  const overview = groups.map((group) => {
    const years = group.start === group.end ? `${group.start}` : `${group.start}–${group.end}`;
    if (isUnknown(group.rows[0])) return `<li>${icon("hint")}<span><strong>${years}:</strong> port not confirmed. Check the cab.</span></li>`;
    return `<li>${icon("check")}<span><strong>${years}:</strong> ${escapeHtml(displayPort(group.portType))}${group.adapterRequired ? " · adapter needed" : " · direct plug-in"}</span></li>`;
  }).join("");

  const body = `<div class="page">
    <p class="eyebrow">${escapeHtml(displayMake(make))} · 2000–2026</p>
    <h1>${escapeHtml(displayMake(make))} diagnostic ports</h1>
    <p class="lead">Year-by-year connector notes for ${escapeHtml(displayMake(make))} trucks.</p>
    <section class="card info"><h2>Port transitions</h2><ul class="notes">${overview}</ul></section>
    <h2 style="margin:24px 0 8px">Choose a year</h2>
    <div class="year-pills">${pills}</div>
    ${faqBlock(faqs)}
  </div>`;

  return layout({
    title: `${displayMake(make)} Diagnostic Port by Year | Truck Port Finder`,
    description: `See the ${displayMake(make)} diagnostic port for every model year from 2000 to 2026, including 6-pin, 9-pin, 14-pin RP1226, and OBD-II ELD cable notes.`,
    path: makePath(make),
    body,
    extraHead: jsonLd({
      "@context": "https://schema.org",
      "@graph": [
        crumbs([{ name: "Home", path: "/" }, { name: displayMake(make), path: makePath(make) }]),
        faqJson(faqs),
      ],
    }),
  });
}

function yearPage(row) {
  const unknown = isUnknown(row);
  const makeName = displayMake(row.make);
  const faqs = yearFaqs(row);
  const title = unknown
    ? `${row.year} ${makeName} Diagnostic Port: Check the Cab | Truck Port Finder`
    : `${row.year} ${makeName} Diagnostic Port & ELD Cable (${displayPort(row.portType)}) | Truck Port Finder`;
  const description = unknown
    ? `The ${row.year} ${makeName} diagnostic port is not confirmed. Check the connector in the cab and match it to the port guides.`
    : `The ${row.year} ${makeName} uses a ${displayPort(row.portType)} diagnostic port${row.adapterRequired ? ` and typically needs a ${displayAdapter(row.recommendedAdapter)} ELD cable` : " and usually does not need an ELD adapter"}.`;

  const top = `<div class="topline"><h1>${row.year} ${escapeHtml(makeName)}</h1>${stepper(row)}<a class="change" href="/">${icon("swap")}Change truck</a></div>`;

  let body;
  let scripts = "";
  if (unknown) {
    const cab = cabCopy(row.make, "Unknown");
    body = `${top}
      <section class="unknown"><h2>Port isn't confirmed for this year. Check your cab.</h2><p>Tap the connector that matches your port.</p></section>
      <div class="matches" role="group" aria-label="Match a connector">
        <button class="card match" data-pins="6" aria-pressed="false" aria-controls="verdict">${art.j1708}6-Pin<small>Round · J1708</small></button>
        <button class="card match" data-pins="9" aria-pressed="false" aria-controls="verdict">${art.j1939}9-Pin<small>Round · J1939</small></button>
        <button class="card match" data-pins="16" aria-pressed="false" aria-controls="verdict">${art["obd-ii"]}16-Pin<small>OBD-II</small></button>
      </div>
      <div id="verdict" tabindex="-1" aria-live="polite">
        <div class="tip">${icon("pin")}<div><strong>Where to look in the cab</strong><p>${escapeHtml(cab.long)}</p></div></div>
        <div class="tip">${icon("hint")}<div><strong>None of these match?</strong><p>Count empty positions too. If you see two rows of seven, check the 14-pin guide.</p><a class="inline" href="/ports/14-pin/">View 14-pin guide ${icon("right")}</a></div></div>
      </div>
      <template id="match-6">${knownPanels(row, { matched: true, portType: "6-Pin J1708", includeFaq: false })}</template>
      <template id="match-9">${knownPanels(row, { matched: true, portType: "9-Pin J1939", includeFaq: false })}</template>
      <template id="match-16">${knownPanels(row, { matched: true, portType: "OBDII", includeFaq: false })}</template>
      ${faqBlock(faqs)}`;
    scripts = `<script src="/assets/unknown.js" defer></script>`;
  } else {
    body = `${top}${knownPanels(row)}`;
  }

  return layout({
    title,
    description,
    path: yearPath(row.make, row.year),
    body,
    robots: unknown ? "noindex, follow" : "index, follow",
    extraHead: jsonLd({
      "@context": "https://schema.org",
      "@graph": [
        crumbs([
          { name: "Home", path: "/" },
          { name: makeName, path: makePath(row.make) },
          { name: `${row.year} ${makeName}`, path: yearPath(row.make, row.year) },
        ]),
        faqJson(faqs),
      ],
    }),
    scripts,
  });
}

function portsIndex() {
    const cards = ["6-Pin J1708", "9-Pin J1939", "14-Pin", "OBDII"]
    .map((portType) => {
      const port = PORTS[portType];
      return `<a class="guide card" href="/ports/${port.slug}/">${art[port.art]}<span><strong>${escapeHtml(port.name)}</strong><small>${escapeHtml(port.shape)}</small></span>${icon("right")}</a>`;
    })
    .join("");
  return layout({
    title: "Truck Diagnostic Port Guides: 9-Pin, 6-Pin, 14-Pin RP1226, OBD-II | Truck Port Finder",
    description: "Visual guides for 9-pin J1939, 6-pin J1708, 14-pin RP1226, and 16-pin OBD-II truck diagnostic ports.",
    path: "/ports/",
    body: `<div class="page"><p class="eyebrow">Connector reference</p><h1>Port guides</h1><p class="lead">Match the socket in the cab, then open the guide for fitment notes.</p><div class="guidegrid">${cards}</div></div>`,
    extraHead: jsonLd({
      "@context": "https://schema.org",
      "@graph": [crumbs([{ name: "Home", path: "/" }, { name: "Port guides", path: "/ports/" }])],
    }),
  });
}

function portPage(portType) {
  const port = PORTS[portType];
  const faqs = portFaqs(portType);
  const matching = trucks.filter((row) => row.portType === portType);
  const makesUsing = sortMakes([...new Set(matching.map((row) => row.make))]);
  const samples = makesUsing.flatMap((make) => {
    const rows = matching.filter((row) => row.make === make);
    return [rows[0], rows[rows.length - 1]].filter(Boolean);
  }).map((row) => `<li><a href="${yearPath(row.make, row.year)}">${row.year} ${escapeHtml(displayMake(row.make))}</a></li>`).join("");

  const steps = [
    `Find the diagnostic connector in the cab.`,
    `Compare the socket with the ${port.name} drawing and count the pin positions.`,
    port.adapterRequired
      ? `If your ELD uses a 9-pin cable, use a ${displayAdapter(port.recommendedAdapter)} harness after confirming compatibility.`
      : "If the socket is a matching 9-pin J1939 port, a compatible ELD can plug in directly.",
  ];

  const copy = {
    "9-Pin J1939": ["Look for eight contacts around one center contact. The drawing stays charcoal; check the socket color in the cab.", "A green Type 2 plug fits either socket. A black Type 1 plug only fits a black socket."],
    "6-Pin J1708": ["Look for one contact near the center, four to the sides and one at the bottom of a round housing.", "A 9-pin ELD needs a 6-to-9-pin cable and support for J1708."],
    "14-Pin": ["Look for two rows of seven positions in a rectangular housing with a locking tab.", "The RP1226 accessory connector may sit behind a dash panel, alongside a separate diagnostic port."],
    OBDII: ["Look for a trapezoid with two rows of eight positions. Some positions can be empty.", "The shape alone doesn’t tell you the protocol. Check your ELD provider’s compatibility list."],
  }[portType];

  const body = `<div class="page guide-page">
    <p class="eyebrow">${escapeHtml(port.shape)} connector</p>
    <h1>${escapeHtml(port.name)} diagnostic port</h1>
    <p class="lead">${escapeHtml(port.description)}</p>
    <div class="face">${art[port.art]}</div>
    <section class="card info"><h2>How to spot it</h2><p>${escapeHtml(copy[0])}</p><p>${escapeHtml(copy[1])}</p></section>
    <section class="card info howto"><h2>How to check this port</h2><ol>${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol></section>
    <section class="card info"><h2>Trucks that commonly use it</h2><p>In this site’s dataset, the ${escapeHtml(port.shortName)} port appears on ${makesUsing.map((make) => escapeHtml(displayMake(make))).join(", ")}.</p><ul class="notes">${samples}</ul></section>
    ${port.adapterRequired ? adapterCard(portType) : colorCard(2019)}
    ${faqBlock(faqs)}
  </div>`;

  return layout({
    title: `${port.title} | Truck Port Finder`,
    description: port.description,
    path: `/ports/${port.slug}/`,
    body,
    extraHead: jsonLd({
      "@context": "https://schema.org",
      "@graph": [
        crumbs([
          { name: "Home", path: "/" },
          { name: "Port guides", path: "/ports/" },
          { name: port.name, path: `/ports/${port.slug}/` },
        ]),
        faqJson(faqs),
        {
          "@type": "HowTo",
          name: `How to identify a ${port.name} truck diagnostic port`,
          step: steps.map((text, index) => ({ "@type": "HowToStep", position: index + 1, text })),
        },
      ],
    }),
  });
}

function notFound() {
  return layout({
    title: "Page not found | Truck Port Finder",
    description: "That Truck Port Finder page could not be found.",
    path: "/404.html",
    robots: "noindex, follow",
    body: `<div class="page"><h1>Page not found</h1><p class="lead">Start from the lookup or open a port guide.</p><p><a class="action" href="/">Back to lookup</a></p></div>`,
  });
}

function sitemap(urls) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}
</urlset>
`;
}

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, "assets"), { recursive: true });
await mkdir(path.join(dist, "data"), { recursive: true });

await cp(path.join(root, "src/css/site.css"), path.join(dist, "assets/site.css"));
await cp(path.join(root, "src/js/lookup.js"), path.join(dist, "assets/lookup.js"));
await cp(path.join(root, "src/js/unknown.js"), path.join(dist, "assets/unknown.js"));
await cp(path.join(root, "src/favicon.svg"), path.join(dist, "favicon.svg"));
await cp(path.join(root, "src/fonts/inter-400.woff"), path.join(dist, "assets/inter-400.woff"));
await cp(path.join(root, "src/fonts/inter-700.woff"), path.join(dist, "assets/inter-700.woff"));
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
    if (!isUnknown(row)) urls.push(canonical(yearPath(make, row.year)));
  }
}

await writeFile(path.join(dist, "sitemap.xml"), sitemap(urls));
await writeFile(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
await cp(path.join(root, "src/og.png"), path.join(dist, "og.png"));

console.log(`Built ${urls.length} sitemap URLs into dist/`);
