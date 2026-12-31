import { mkdir, readFile, writeFile, cp, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SITE_NAME,
  SITE_URL,
  OG_IMAGE,
  AMAZON_ASSOCIATE_STATEMENT,
  LEGAL_UPDATED,
  MAKE_ORDER,
  PORTS,
  escapeHtml,
  makeSlug,
  displayMake,
  displayPort,
  displayAdapter,
  adapterBadge,
  adapterSummary,
  ADAPTER_WHY,
  isUnknown,
  canonical,
  yearPath,
  makePath,
  portPath,
  affiliateHref,
  contactEmail,
  groupTransitions,
  eraLabel,
  cabCopy,
  rp1226Copy,
  yearFaqs,
  makeFaqs,
  portFaqs,
  sixteenPinMatchType,
  jsonLd,
} from "./site.mjs";
import { loadArt, icon } from "./art.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const trucks = JSON.parse(await readFile(path.join(root, "data/truck-ports.json"), "utf8"));
const affiliates = JSON.parse(await readFile(path.join(root, "data/affiliate-links.json"), "utf8"));
const siteConfig = JSON.parse(await readFile(path.join(root, "data/site-config.json"), "utf8"));
const art = await loadArt(root);
const privacyEmail = contactEmail(siteConfig);

function sortMakes(makes) {
  return [...makes].sort((a, b) => {
    const ai = MAKE_ORDER.indexOf(a);
    const bi = MAKE_ORDER.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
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

function face(portType) {
  const port = PORTS[portType];
  return port ? art[port.art] : "";
}

function paidLinkBadge() {
  return `<span class="paid-link">Affiliate link</span>`;
}

function buyButton(item, label = "Check price on Amazon") {
  const href = affiliateHref(item, affiliates);
  if (!href) return "";
  return `<div class="cta-row"><a class="action" rel="sponsored noopener" target="_blank" href="${escapeHtml(href)}">${escapeHtml(label)} ${icon("right")}</a>${paidLinkBadge()}</div>`;
}

function outboundLink(item, label, { sponsored = true } = {}) {
  const href = affiliateHref(item, affiliates);
  if (!href) return "";
  const rel = sponsored ? "sponsored noopener" : "noopener";
  return `<div class="inline-cta"><a class="inline" href="${escapeHtml(href)}" rel="${rel}" target="_blank">${escapeHtml(label)} ${icon("right")}</a>${paidLinkBadge()}</div>`;
}

function disclosure() {
  return `<p class="disclosure">Affiliate link. Truck Port Finder may earn a commission if you buy through this link, at no extra cost to you. <a href="/disclosure/">Affiliate disclosure</a></p>`;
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
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-KQXD2SP9');</script>
<!-- End Google Tag Manager -->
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
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-KQXD2SP9" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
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
    <div class="foot-top">
      <span>Truck Port Finder</span>
      <a href="#top">Back to top ${icon("up")}</a>
    </div>
    <nav class="foot-links" aria-label="Site">
      <a href="/about/">About</a>
      <a href="/privacy/">Privacy Policy</a>
      <a href="/disclosure/">Affiliate Disclosure</a>
    </nav>
  </footer>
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
    "6-Pin J1708": ["Look for a round 6-pin socket.", "Make sure your ELD can read J1708. The cable only changes the plug."],
    "14-Pin": ["Count two rows of seven positions.", "Check with your ELD provider that the RP1226 harness and data bus match this truck."],
    OBDII: ["Count two rows of eight positions.", "Ask your ELD provider if they support this truck’s protocol before you pick a cable."],
    "16-Pin J1939": ["This Volvo/Mack port is not standard OBD-II.", "J1939 uses pins 3 and 11, so a generic OBD-II cable won’t work."],
  }[portType];
  const cable = portType === "6-Pin J1708" ? art["cable-round"] : art["cable-square"];
  return `<section class="card hardware">
    <div class="row"><div><div class="eyebrow">Recommended adapter</div><h2>${escapeHtml(port.name)} → 9-Pin ELD</h2></div>${cable}</div>
    <p>${escapeHtml(ADAPTER_WHY)}</p>
    <ul class="notes">${notes.map((text) => `<li>${icon("check")}${escapeHtml(text)}</li>`).join("")}</ul>
    ${buyButton(item)}
    ${affiliateHref(item, affiliates) ? disclosure() : ""}
  </section>`;
}

function colorCard(year, row = null) {
  const green = row?.greenType2 || year >= 2016;
  const type2 = affiliates.accessories?.type2Adapter;
  if (green) {
    return `<section class="card comparison"><h2>Black vs. Green 9-Pin</h2>
      <div class="type"><i class="swatch"></i><p><strong>Black · Type 1</strong><br>Older 250 kbps gear, like a Garmin eLog.</p></div>
      <div class="type"><i class="swatch green"></i><p><strong>Green · Type 2</strong><br>This is the newer 500 kbps socket. A modern ELD plugs in as-is, and a black plug won’t fit.</p></div>
      <p>If you’ve got an older black Type 1 cable, you’ll need a Type 2-to-Type 1 adapter or a green 9-pin cable.</p>
      ${outboundLink(type2, type2?.label || "Type 2 to Type 1 adapter")}
    </section>`;
  }
  return `<section class="card comparison"><h2>Check the plug color</h2><p>A black socket takes a black or green plug. A green socket needs a green Type 2 plug.</p></section>`;
}

function helpfulCard() {
  const splitter = affiliates.accessories?.ySplitter;
  const reader = affiliates.accessories?.codeReader;
  const eld = affiliates.eldSolutions?.[0];
  const splitterHref = affiliateHref(splitter, affiliates);
  const readerHref = affiliateHref(reader, affiliates);
  const eldHref = affiliateHref(eld, affiliates);
  const hasPaidLink = Boolean(splitterHref || readerHref || eldHref);
  return `<section class="card assist">
    <h2>Helpful in the cab</h2>
    <div class="row"><div><h3>${escapeHtml(splitter?.label || "9-pin Y-splitter")}</h3><p>${escapeHtml(splitter?.summary || "")}</p></div>${art["cable-y"]}</div>
    ${outboundLink(splitter, "View 9-pin Y-splitter")}
    ${outboundLink(reader, reader?.label || "J1939 diesel code reader")}
    ${eldHref ? outboundLink(eld, eld.label) : `<p class="inline">${escapeHtml(eld?.label || "Need an ELD for this truck?")}</p>`}
    ${hasPaidLink ? disclosure() : ""}
  </section>`;
}

function rp1226Note(row) {
  if (!row.rp1226 && row.portType !== "14-Pin") return "";
  const item = affiliates.adapters?.["14-Pin to 9-Pin"];
  return `<section class="card info rp1226-note">
    <div class="eyebrow">Also equipped with</div>
    <h2>14-Pin RP1226</h2>
    <p>${escapeHtml(rp1226Copy(row.make))}</p>
    <p>Use RP1226 if you want the primary diagnostic port left free for a shop scan tool. California Clean Truck Check still reads the primary 9-pin or 16-pin diagnostic port, not RP1226. If you connect a 9-pin ELD through this accessory port, you’ll need an RP1226 harness.</p>
    <p><a class="inline" href="/ports/14-pin/">Open the 14-pin RP1226 guide ${icon("right")}</a></p>
    ${buyButton(item, "Check RP1226 cable")}
    ${affiliateHref(item, affiliates) ? disclosure() : ""}
  </section>`;
}

function modelNotes(row) {
  if (!row.notes?.length) return "";
  return `<section class="card info model-notes"><h2>Model &amp; transition notes</h2><ul class="notes">${row.notes.map((text) => `<li>${icon("hint")}${escapeHtml(text)}</li>`).join("")}</ul></section>`;
}

function verifySheet(row) {
  if (!row.verifyPort) return "";
  const sixteen = sixteenPinMatchType(row);
  const sixteenLabel = sixteen === "16-Pin J1939" ? "J1939" : "OBD-II";
  return `<section class="unknown verify"><h2>Visually verify the connector in the cab</h2><p>Model and build date can put a different connector in the cab this year. Tap the one that matches your port.</p></section>
    <div class="matches" role="group" aria-label="Match a connector">
      <button class="card match" data-pins="6" aria-pressed="false" aria-controls="verdict">${art.j1708}6-Pin<small>Round · J1708</small></button>
      <button class="card match" data-pins="9" aria-pressed="false" aria-controls="verdict">${art.j1939}9-Pin<small>Round · J1939</small></button>
      <button class="card match" data-pins="16" aria-pressed="false" aria-controls="verdict">${art["obd-ii"]}16-Pin<small>${sixteenLabel}</small></button>
    </div>
    <div id="verdict" tabindex="-1" aria-live="polite">
      <div class="tip">${icon("hint")}<div><strong>None of these match?</strong><p>Count the empty spots too. Two rows of seven means you’re looking at 14-Pin RP1226, which is an accessory connector and doesn’t replace the diagnostic port.</p><a class="inline" href="/ports/14-pin/">View 14-pin guide ${icon("right")}</a></div></div>
    </div>
    <template id="match-6">${knownPanels(row, { matched: true, portType: "6-Pin J1708", includeFaq: false, includeVerify: false })}</template>
    <template id="match-9">${knownPanels(row, { matched: true, portType: "9-Pin J1939", includeFaq: false, includeVerify: false })}</template>
    <template id="match-16">${knownPanels(row, { matched: true, portType: sixteen, includeFaq: false, includeVerify: false })}</template>`;
}

function yearNote(row) {
  const groups = groupTransitions(byMake[row.make]);
  const index = groups.findIndex((group) => row.year >= group.start && row.year <= group.end);
  const current = groups[index];
  const prev = groups[index - 1];
  const next = groups[index + 1];
  const make = displayMake(row.make);
  if (isUnknown(row) && next) {
    return `From our data, ${make} moved to ${displayPort(next.portType)} around <a href="${yearPath(row.make, next.start)}">${next.start}</a>. If yours was built around that year, check the socket before you buy a cable.`;
  }
  if (row.portType === "14-Pin") {
    return `From our data, 14-Pin RP1226 shows up around ${current.start}. Some earlier models already had it, and you may still find a separate 9-pin service port.`;
  }
  if (prev && next) {
    return `From our data, ${make} moved from ${displayPort(prev.portType)} to ${displayPort(row.portType)} around <a href="${yearPath(row.make, current.start)}">${current.start}</a>. The next change looks like <a href="${yearPath(row.make, next.start)}">${displayPort(next.portType)} around ${next.start}</a>. Trucks built around either changeover year can have either port, so check yours.`;
  }
  if (prev) {
    return `From our data, ${make} moved from the ${displayPort(prev.portType)} port to the ${displayPort(row.portType)} port around <a href="${yearPath(row.make, current.start)}">${current.start}</a>. If your truck was built close to that year, take a quick look before you buy a cable.`;
  }
  if (next) {
    return `From our data, ${make} stayed on the ${displayPort(row.portType)} through about ${current.end}, then moved to <a href="${yearPath(row.make, next.start)}">${displayPort(next.portType)} around ${next.start}</a>. Trucks built around the changeover year can have either port, so check yours.`;
  }
  return `From our data, ${make} used the ${displayPort(row.portType)} from about ${current.start} through ${current.end}. Match the socket in the cab, then check your ELD provider’s vehicle list before you order a cable.`;
}

function answerCard(row, { matched = false, portType = row.portType } = {}) {
  const port = PORTS[portType];
  const direct = portType === "9-Pin J1939";
  const location = matched ? "Matches the connector you picked" : cabCopy(row.make, portType).short;
  const secondary = !matched && row.rp1226
    ? `<div class="secondary-port">${icon("plug")}<span>Also equipped with: 14-Pin RP1226</span></div>`
    : "";
  return `<section class="card answer"><div class="row"><div class="face">${face(portType)}</div><div>
    <h2>${escapeHtml(port.name)}</h2>
    ${secondary}
  </div></div>
  <span class="badge ${direct ? "direct" : ""}">${icon(direct ? "check" : "plug")}${escapeHtml(adapterBadge(!direct))}</span>
  <div class="location">${icon(matched ? "check" : "pin")}${escapeHtml(location)}</div></section>`;
}

function knownPanels(row, { matched = false, portType = row.portType, includeFaq = true, includeVerify = true } = {}) {
  const faqs = yearFaqs({ ...row, portType, adapterRequired: PORTS[portType]?.adapterRequired ?? row.adapterRequired });
  const cab = cabCopy(row.make, portType);
  const showCabArt = portType !== "14-Pin" && ["Freightliner", "Peterbilt", "Kenworth", "International", "Western Star"].includes(row.make);
  return `<div class="resultgrid">
    <div class="stack">
      ${answerCard(row, { matched, portType })}
      ${portType === "16-Pin J1939" ? `<section class="card warning-callout"><h2>Not standard OBD-II</h2><p>This Volvo/Mack 16-pin port has the same trapezoid shape as OBD-II, but it carries J1939 on pins 3 and 11. Standard OBD-II CAN uses pins 6 and 14, so a generic OBD-II cable won’t work.</p></section>` : ""}
      ${portType === "9-Pin J1939" ? `${colorCard(row.year, row)}${helpfulCard()}` : adapterCard(portType)}
      ${rp1226Note({ ...row, portType, rp1226: matched ? portType === "14-Pin" : row.rp1226 })}
      ${matched ? "" : modelNotes(row)}
    </div>
    <div class="secondary">
      <section class="card info"><h2>Where to look in the cab</h2>${showCabArt ? `<div class="cabart">${art.cab}</div>` : ""}<p>${escapeHtml(cab.long)}</p>
        ${matched ? "" : `<div class="transition"><h3>Model year changes</h3><p>${yearNote(row)}</p></div>`}
      </section>
      ${includeFaq ? faqBlock(faqs) : ""}
    </div>
  </div>
  ${includeVerify && !matched ? verifySheet(row) : ""}`;
}

function lookupMakeOptions(makeList) {
  return [`<option value="" disabled selected>Select make</option>`]
    .concat(makeList.map((make) => `<option value="${escapeHtml(make)}">${escapeHtml(displayMake(make))}</option>`))
    .join("");
}

function lookupYearOptions(years) {
  return [`<option value="" disabled selected>Select year</option>`]
    .concat(years.map((year) => `<option value="${year}">${year}</option>`))
    .join("");
}

function homepage() {
  const lookupYears = [...new Set(trucks.map((row) => row.year))].sort((a, b) => b - a);
  const makeOptions = lookupMakeOptions(makes);
  const yearOptions = lookupYearOptions(lookupYears);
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

  const guides = ["6-Pin J1708", "9-Pin J1939", "14-Pin", "OBDII", "16-Pin J1939"].map((portType) => {
    const port = PORTS[portType];
    return `<a class="guide card" href="/ports/${port.slug}/">${art[port.art]}<span><strong>${escapeHtml(port.name)}</strong><small>${escapeHtml(port.shape)}</small></span>${icon("right")}</a>`;
  }).join("");

  const body = `
    <div class="hero"><div><h1>Find your truck’s<br>diagnostic port</h1><p>Check your port type and see if your ELD needs an adapter.</p></div>${art.tractor}</div>
    <form class="card lookup" id="lookup-form" aria-label="Truck lookup">
      <div class="fields">
        <label>Make<span class="select"><select required name="make" id="make">${makeOptions}</select>${icon("down")}</span></label>
        <label>Year<span class="select"><select required name="year" id="year">${yearOptions}</select>${icon("down")}</span></label>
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
        <div class="sectiontitle"><h2>Browse by make</h2><span>2000–2027</span></div>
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
    description: "Look up a truck diagnostic port by make and year. See whether you need a 6-pin, Volvo/Mack 16-pin J1939, or OBD-II ELD cable, or if the truck already has a 9-pin J1939 port.",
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
    return `<li>${icon("check")}<span><strong>${years}:</strong> ${escapeHtml(displayPort(group.portType))} · ${escapeHtml(adapterSummary(group.adapterRequired))}</span></li>`;
  }).join("");

  const body = `<div class="page">
    <p class="eyebrow">${escapeHtml(displayMake(make))} · 2000–2027</p>
    <h1>${escapeHtml(displayMake(make))} diagnostic ports</h1>
    <p class="lead">Pick a year to see which diagnostic port that ${escapeHtml(displayMake(make))} uses and whether a 9-pin ELD needs an adapter.</p>
    <section class="card info"><h2>Port transitions</h2><p>From our data, these are the ports by year. Trucks built near a change can vary, so check the cab.</p><ul class="notes">${overview}</ul></section>
    <h2 style="margin:24px 0 8px">Choose a year</h2>
    <div class="year-pills">${pills}</div>
    ${faqBlock(faqs)}
  </div>`;

  return layout({
    title: `${displayMake(make)} Diagnostic Port by Year | Truck Port Finder`,
    description: `Look up the ${displayMake(make)} diagnostic port for each model year from 2000 to 2027, including 6-pin, 9-pin, Volvo/Mack 16-pin J1939, RP1226, and OBD-II ELD cable notes.`,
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
  const makeName = displayMake(row.make);
  const faqs = yearFaqs(row);
  const title = `${row.year} ${makeName} Diagnostic Port & ELD Cable (${displayPort(row.portType)}) | Truck Port Finder`;
  const adapterName = displayAdapter(row.recommendedAdapter);
  const adapterArticle = /^[aeiou]/i.test(adapterName) ? "an" : "a";
  const description = `The ${row.year} ${makeName} uses a ${displayPort(row.portType)} diagnostic port${row.adapterRequired ? ` and needs ${adapterArticle} ${adapterName} ELD cable for a 9-pin device` : " and most ELDs plug in without an adapter"}${row.rp1226 ? ". Many of these trucks also have a 14-Pin RP1226 accessory connector" : ""}.`;

  const top = `<div class="topline"><h1>${row.year} ${escapeHtml(makeName)}</h1>${stepper(row)}<a class="change" href="/">${icon("swap")}Change truck</a></div>`;
  const body = `${top}${knownPanels(row)}`;
  const scripts = row.verifyPort ? `<script src="/assets/unknown.js" defer></script>` : "";

  return layout({
    title,
    description,
    path: yearPath(row.make, row.year),
    body,
    robots: "index, follow",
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
    const cards = ["6-Pin J1708", "9-Pin J1939", "14-Pin", "OBDII", "16-Pin J1939"]
    .map((portType) => {
      const port = PORTS[portType];
      return `<a class="guide card" href="/ports/${port.slug}/">${art[port.art]}<span><strong>${escapeHtml(port.name)}</strong><small>${escapeHtml(port.shape)}</small></span>${icon("right")}</a>`;
    })
    .join("");
  return layout({
    title: "Truck Diagnostic Port Guides: 9-Pin, 6-Pin, 14-Pin RP1226, OBD-II, Volvo/Mack 16-Pin | Truck Port Finder",
    description: "Visual guides for 9-pin J1939, 6-pin J1708, 14-pin RP1226, 16-pin OBD-II, and Volvo/Mack 16-pin J1939 truck diagnostic ports.",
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
  const matching = portType === "14-Pin"
    ? trucks.filter((row) => row.rp1226)
    : trucks.filter((row) => row.portType === portType);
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
    "14-Pin": ["Look for two rows of seven positions in a rectangular housing with a locking tab.", "The RP1226 accessory connector sits alongside the primary diagnostic port. It does not replace that port. California Clean Truck Check still uses the primary 9-pin or 16-pin diagnostic port."],
    OBDII: ["Look for a trapezoid with two rows of eight positions. Some positions can be empty.", "The shape alone doesn’t tell you the protocol. Volvo and Mack 16-pin ports look similar but carry J1939 on pins 3 and 11, not standard OBD-II."],
    "16-Pin J1939": ["Look for a trapezoid with two rows of eight positions, the same outline as OBD-II.", "This Volvo/Mack port is NOT standard OBD-II. It carries J1939 on pins 3 and 11. Standard OBD-II CAN uses pins 6 and 14, so a generic OBD-II cable will not work."],
  }[portType];

  const body = `<div class="page guide-page">
    <p class="eyebrow">${escapeHtml(port.shape)} connector</p>
    <h1>${escapeHtml(port.name)} ${portType === "14-Pin" ? "connector" : "diagnostic port"}</h1>
    <p class="lead">${escapeHtml(port.description)}</p>
    <div class="face">${art[port.art]}</div>
    <section class="card info"><h2>How to spot it</h2><p>${escapeHtml(copy[0])}</p><p>${escapeHtml(copy[1])}</p></section>
    <section class="card info howto"><h2>How to check this port</h2><ol>${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol></section>
    <section class="card info"><h2>${portType === "14-Pin" ? "Trucks that commonly have it" : "Trucks that commonly use it"}</h2><p>In this site’s dataset, the ${escapeHtml(port.shortName)} ${portType === "14-Pin" ? "accessory connector" : "port"} appears on ${makesUsing.map((make) => escapeHtml(displayMake(make))).join(", ")}.</p><ul class="notes">${samples}</ul></section>
    ${port.adapterRequired ? adapterCard(portType) : colorCard(2019, { greenType2: true })}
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

function legalCrumbs(name, pagePath) {
  return jsonLd({
    "@context": "https://schema.org",
    "@graph": [crumbs([{ name: "Home", path: "/" }, { name, path: pagePath }])],
  });
}

function privacyContactSection() {
  if (privacyEmail) {
    return `<p>For privacy or data questions, email <a class="inline" href="mailto:${escapeHtml(privacyEmail)}">${escapeHtml(privacyEmail)}</a>.</p>`;
  }
  return `<p>This site does not currently list a public contact email. When a contact address is published, it will appear in this section. Until then, this policy and the <a href="/disclosure/">affiliate disclosure</a> describe how Truck Port Finder handles information.</p>`;
}

function aboutPage() {
  const body = `<div class="page legal">
    <p class="eyebrow">About this site</p>
    <h1>About Truck Port Finder</h1>
    <p class="lead">A free lookup for the diagnostic port in a commercial truck cab, so you can confirm the connector before you order an ELD cable.</p>
    <div class="stack-cards">
      <section class="card info">
        <h2>What this site does</h2>
        <p>Truck Port Finder helps you look up a truck diagnostic port by make and year. After you pick a truck, the page shows the connector this guide lists for that year, where to look in the cab, and whether a 9-pin ELD usually needs an adapter.</p>
        <p>The site covers common U.S. makes from 2000 through 2027, plus visual guides for 6-pin J1708, 9-pin J1939, 14-pin RP1226, 16-pin OBD-II, and Volvo/Mack 16-pin J1939.</p>
      </section>
      <section class="card info">
        <h2>Who it is built for</h2>
        <p>This site is built for U.S. truck drivers, owner-operators, and diesel mechanics who need to figure out a cab diagnostic port and the matching ELD adapter quickly.</p>
        <p>It is a field reference. It does not replace the truck’s service information or your ELD provider’s vehicle list.</p>
      </section>
      <section class="card info">
        <h2>How to verify a cab port before ordering</h2>
        <ol>
          <li>Look up the make and year, then read the location notes for that truck.</li>
          <li>Find the diagnostic connector in the cab. On many trucks it sits on the lower dash, near the steering column or the driver’s kick panel.</li>
          <li>Count every pin position on the face of the connector, including empty cavities. Ignore keyways and mounting tabs.</li>
          <li>Compare the socket with the drawings in the <a href="/ports/">port guides</a>. A round 6-pin, round 9-pin, rectangular 14-pin, and trapezoid 16-pin connector do not interchange.</li>
          <li>If the year page asks you to visually verify the port, match the connector in the cab to the 6-pin, 9-pin, or 16-pin faces before you choose a cable.</li>
          <li>On Volvo and Mack trucks with a 16-pin port, confirm it is J1939 on pins 3 and 11. A generic OBD-II cable will not work.</li>
          <li>Confirm cable and protocol support with your ELD provider before you order. A matching plug shape alone does not guarantee the device will talk to the truck.</li>
        </ol>
        <p>Trucks built near a model-year change can have a different connector than the year list. Always match the socket in the cab.</p>
      </section>
      <section class="card info">
        <h2>How recommendations are chosen</h2>
        <p>Port notes and adapter guidance are based on truck compatibility: the connector type, pin count, and whether a 9-pin ELD typically needs a harness. See the <a href="/disclosure/">affiliate disclosure</a> for how shopping links work, and the <a href="/privacy/">privacy policy</a> for how this site handles information.</p>
      </section>
    </div>
  </div>`;

  return layout({
    title: "About Truck Port Finder | Diagnostic Port Lookup for Drivers and Mechanics",
    description: "Truck Port Finder helps U.S. truck drivers, owner-operators, and diesel mechanics identify a cab diagnostic port and confirm the matching ELD adapter before ordering.",
    path: "/about/",
    body,
    extraHead: legalCrumbs("About", "/about/"),
  });
}

function privacyPage() {
  const body = `<div class="page legal">
    <p class="eyebrow">Privacy</p>
    <h1>Privacy Policy</h1>
    <p class="lead">This policy explains what Truck Port Finder does with information when you use truckportfinder.com. Last updated December 31, 2026.</p>
    <div class="stack-cards">
      <section class="card info">
        <h2>The short version</h2>
        <p>Truck Port Finder is a static informational website. There are no user accounts and no sign-up forms. This site does not ask for your name, email, phone number, or payment details, and it does not sell personal information.</p>
      </section>
      <section class="card info">
        <h2>What stays on your device</h2>
        <p>The homepage lookup can remember the last make and year you selected in your browser’s session storage. That stays on your device so the form is easier to reuse. It is not sent to Truck Port Finder as an account record.</p>
      </section>
      <section class="card info">
        <h2>Hosting and server logs</h2>
        <p>The site is hosted on Netlify as static files. Like most websites, the host keeps standard server and access logs. Those logs can include technical details such as IP address, browser type, requested page, and the date and time of the request. They are used to deliver the site, keep it secure, and diagnose problems.</p>
      </section>
      <section class="card info">
        <h2>Analytics</h2>
        <p>This site uses Google Analytics, through Google Tag Manager, to count visits and see which pages are used and where visitors come from. Google Analytics uses cookies for this. You can read <a href="https://policies.google.com/privacy">Google’s privacy policy</a> and opt out with the <a href="https://tools.google.com/dlpage/gaoptout">Google Analytics opt-out add-on</a>.</p>
      </section>
      <section class="card info">
        <h2>Affiliate and partner links</h2>
        <p>Some pages include links to Amazon or ELD providers. If you click one of those links, you leave Truck Port Finder and go to that company’s site. Those sites set their own cookies and follow their own privacy policies. Truck Port Finder does not control cookies or data practices on Amazon, ELD provider sites, or other third-party pages.</p>
        <p>Read the <a href="/disclosure/">affiliate disclosure</a> for how those links work.</p>
      </section>
      <section class="card info">
        <h2>Cookies and browser controls</h2>
        <p>Truck Port Finder does not use account cookies, because there are no accounts. Your browser still lets you block or delete cookies, clear site data, and control storage used by websites you visit. Blocking cookies on this site should not stop you from looking up a truck port. Third-party sites you open from a shopping or ELD link have their own cookie settings.</p>
      </section>
      <section class="card info">
        <h2>Privacy questions</h2>
        ${privacyContactSection()}
      </section>
    </div>
  </div>`;

  return layout({
    title: "Privacy Policy | Truck Port Finder",
    description: "Truck Port Finder is a static site with no user accounts. Learn how hosting logs, optional analytics, and third-party affiliate links work.",
    path: "/privacy/",
    body,
    extraHead: legalCrumbs("Privacy Policy", "/privacy/"),
  });
}

function disclosurePage() {
  const body = `<div class="page legal">
    <p class="eyebrow">Shopping links</p>
    <h1>Affiliate Disclosure</h1>
    <p class="lead">This page explains how Truck Port Finder may earn money from some outbound links. Last updated ${escapeHtml(LEGAL_UPDATED)}.</p>
    <div class="associate-callout">
      <p>${escapeHtml(AMAZON_ASSOCIATE_STATEMENT)}</p>
    </div>
    <div class="stack-cards">
      <section class="card info">
        <h2>How commissions work</h2>
        <p>Truck Port Finder may earn a commission when you click a link to Amazon or an ELD partner program and then buy a qualifying product or service. That commission comes from the retailer or partner. You do not pay extra because you used a link on this site.</p>
        <p>When a shopping or partner link is shown, it is marked as an affiliate link next to the button or text link.</p>
      </section>
      <section class="card info">
        <h2>Recommendations are based on the truck</h2>
        <p>Port notes and adapter recommendations are based on truck compatibility: the diagnostic connector, pin count, and whether a 9-pin ELD typically needs a matching harness. They are not ranked by commission rate.</p>
        <p>Always confirm the socket in the cab and check compatibility with your ELD provider before you order.</p>
      </section>
      <section class="card info">
        <h2>Prices and availability</h2>
        <p>Truck Port Finder does not hardcode product prices. If a shopping link is available, check the current price and availability on the retailer’s site. Listings can change after this page is published.</p>
      </section>
      <section class="card info">
        <h2>Amazon Associates</h2>
        <p>${escapeHtml(AMAZON_ASSOCIATE_STATEMENT)} Amazon and the Amazon logo are trademarks of Amazon.com, Inc. or its affiliates.</p>
        <p>Amazon’s privacy policy applies after you leave this site. See the <a href="/privacy/">privacy policy</a> for how Truck Port Finder itself handles information.</p>
      </section>
    </div>
  </div>`;

  return layout({
    title: "Affiliate Disclosure | Truck Port Finder",
    description: "As an Amazon Associate I earn from qualifying purchases. Truck Port Finder may earn commissions from Amazon or ELD partner links at no extra cost to you.",
    path: "/disclosure/",
    body,
    extraHead: legalCrumbs("Affiliate Disclosure", "/disclosure/"),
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
await cp(path.join(root, "data/site-config.json"), path.join(dist, "data/site-config.json"));

const urls = [canonical("/")];
await writePage("index.html", homepage());
await writePage("404.html", notFound());
await writePage("about/index.html", aboutPage());
await writePage("privacy/index.html", privacyPage());
await writePage("disclosure/index.html", disclosurePage());
urls.push(canonical("/about/"), canonical("/privacy/"), canonical("/disclosure/"));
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
await writeFile(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
await cp(path.join(root, "src/og.png"), path.join(dist, "og.png"));

console.log(`Built ${urls.length} sitemap URLs into dist/`);
