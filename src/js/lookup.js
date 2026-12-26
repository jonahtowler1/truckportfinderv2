const SITE = {
  makeSlug(make) {
    return make.toLowerCase().replace(/\//g, "-").replace(/\s+/g, "-");
  },
  displayMake(make) {
    return make === "Hino/Isuzu" ? "Hino / Isuzu" : make;
  },
  displayPort(portType) {
    if (portType === "OBDII") return "OBD-II 16-pin";
    if (portType === "Unknown") return "Not confirmed";
    return portType;
  },
  displayAdapter(adapter) {
    if (!adapter) return "None";
    if (adapter === "OBDII to 9-Pin") return "OBD-II to 9-Pin";
    return adapter;
  },
  article(phrase) {
    return /^[aeiou]/i.test(String(phrase).trim()) ? "an" : "a";
  },
  portSlug(portType) {
    return {
      "9-Pin J1939": "9-pin-j1939",
      "6-Pin J1708": "6-pin-j1708",
      "14-Pin": "14-pin",
      OBDII: "obd-ii",
    }[portType] || null;
  },
  isUnknown(row) {
    return row.portType === "Unknown" || row.adapterRequired === null;
  },
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function affiliateHref(item, config) {
  if (!item) return "";
  if (item.url) return item.url;
  if (item.asin && config.amazonAssociateTag) {
    return `https://www.amazon.com/dp/${encodeURIComponent(item.asin)}?tag=${encodeURIComponent(config.amazonAssociateTag)}`;
  }
  return "";
}

function adapterCard(row, config) {
  if (!row.adapterRequired || !row.recommendedAdapter) return "";
  const item = config?.adapters?.[row.recommendedAdapter];
  const href = affiliateHref(item, config || {});
  const label = item?.label || row.recommendedAdapter;
  const adapterName = SITE.displayAdapter(row.recommendedAdapter);
  const summary = item?.summary || `Most modern ELDs need ${SITE.article(adapterName)} ${adapterName} adapter for this port.`;
  const action = href
    ? `<a class="button" href="${escapeHtml(href)}" rel="nofollow sponsored noopener noreferrer" target="_blank">View recommended adapter</a>`
    : `<p class="placeholder">Shopping link not configured yet. Search for “${escapeHtml(item?.searchQuery || row.recommendedAdapter)}” when you are ready to buy.</p>`;

  return `
    <aside class="adapter-card">
      <h3>Recommended adapter</h3>
      <p><strong>${escapeHtml(label)}</strong> — ${escapeHtml(summary)}</p>
      ${action}
    </aside>
  `;
}

function resultMarkup(row, config) {
  const make = SITE.displayMake(row.make);
  const yearHref = `/${SITE.makeSlug(row.make)}/${row.year}/`;
  const makeHref = `/${SITE.makeSlug(row.make)}/`;
  const unknown = SITE.isUnknown(row);
  const portHref = SITE.portSlug(row.portType) ? `/ports/${SITE.portSlug(row.portType)}/` : "/ports/";

  if (unknown) {
    return `
      <article class="result-card card">
        <div class="result-top">
          <div>
            <div class="truck-title">${row.year} ${escapeHtml(make)}</div>
            <div class="truck-subtitle">Diagnostic port not confirmed yet</div>
          </div>
          <div class="tag unknown">Check the cab</div>
        </div>
        <div class="detail-row"><span>Port type</span><strong>Not confirmed</strong></div>
        <div class="detail-row"><span>Pin count</span><strong>Unknown</strong></div>
        <div class="note unknown">
          <strong>Look at the port in the cab</strong>
          <p>The diagnostic port for this ${escapeHtml(make)} year is not confirmed yet. Sit in the truck, find the connector under the dash, count the pins, and compare it with the <a href="/ports/">port visual and pin guide</a>.</p>
        </div>
        <p style="margin-top:16px"><a href="${yearHref}">Open the ${row.year} ${escapeHtml(make)} page</a> · <a href="${makeHref}">All ${escapeHtml(make)} years</a></p>
      </article>
    `;
  }

  const needsAdapter = row.adapterRequired === true;
  const tagClass = needsAdapter ? "warn" : "ok";
  const tagText = needsAdapter ? "Adapter needed" : "No adapter needed";
  const note = needsAdapter
    ? `<div class="note warn"><strong>Adapter needed</strong><p>This truck uses ${SITE.article(SITE.displayPort(row.portType))} ${escapeHtml(SITE.displayPort(row.portType))} connector. Most modern ELDs, telematics systems, and scan tools need ${SITE.article(SITE.displayAdapter(row.recommendedAdapter))} <strong>${escapeHtml(SITE.displayAdapter(row.recommendedAdapter))}</strong> adapter.</p></div>`
    : `<div class="note ok"><strong>No adapter needed</strong><p>This truck uses a standard 9-pin J1939 diagnostic connector. Most ELDs can plug in directly after you confirm the port in the cab.</p></div>`;

  return `
    <article class="result-card card">
      <div class="result-top">
        <div>
          <div class="truck-title">${row.year} ${escapeHtml(make)}</div>
          <div class="truck-subtitle">Diagnostic port information</div>
        </div>
        <div class="tag ${tagClass}">${tagText}</div>
      </div>
      <div class="detail-row"><span>Port type</span><strong>${escapeHtml(SITE.displayPort(row.portType))}</strong></div>
      <div class="detail-row"><span>Pin count</span><strong>${row.pins ?? "Unknown"}</strong></div>
      <div class="detail-row"><span>ELD adapter</span><strong>${needsAdapter ? escapeHtml(SITE.displayAdapter(row.recommendedAdapter)) : "None"}</strong></div>
      ${note}
      ${needsAdapter ? adapterCard(row, config) : ""}
      <p style="margin-top:16px"><a href="${portHref}">How to spot this connector</a> · <a href="${yearHref}">Open the ${row.year} ${escapeHtml(make)} page</a> · <a href="${makeHref}">All ${escapeHtml(make)} years</a></p>
    </article>
  `;
}

async function initLookup() {
  const makeSelect = document.getElementById("make");
  const yearSelect = document.getElementById("year");
  const result = document.getElementById("result");
  const form = document.getElementById("lookup-form");
  if (!makeSelect || !yearSelect || !result || !form) return;

  let truckData = [];
  let affiliateConfig = { adapters: {} };

  try {
    const [truckResponse, affiliateResponse] = await Promise.all([
      fetch("/data/truck-ports.json"),
      fetch("/data/affiliate-links.json"),
    ]);
    truckData = await truckResponse.json();
    if (affiliateResponse.ok) affiliateConfig = await affiliateResponse.json();
  } catch (error) {
    result.innerHTML = `<div class="note warn"><strong>Could not load truck data</strong><p>Refresh the page and try again.</p></div>`;
    return;
  }

  const makeOrder = [
    "Freightliner",
    "Peterbilt",
    "Kenworth",
    "International",
    "Volvo",
    "Mack",
    "Western Star",
    "Hino/Isuzu",
    "Light Duty",
  ];
  const makes = [...new Set(truckData.map((item) => item.make))].sort((a, b) => {
    const ai = makeOrder.indexOf(a);
    const bi = makeOrder.indexOf(b);
    if (ai === -1 && bi === -1) return SITE.displayMake(a).localeCompare(SITE.displayMake(b));
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  makes.forEach((make) => {
    const option = document.createElement("option");
    option.value = make;
    option.textContent = SITE.displayMake(make);
    makeSelect.appendChild(option);
  });

  function fillYears() {
    const make = makeSelect.value;
    const years = [...new Set(
      truckData.filter((item) => !make || item.make === make).map((item) => item.year)
    )].sort((a, b) => b - a);

    yearSelect.innerHTML = `<option value="">Select year</option>`;
    years.forEach((year) => {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = String(year);
      yearSelect.appendChild(option);
    });
  }

  fillYears();
  makeSelect.addEventListener("change", fillYears);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const make = makeSelect.value;
    const year = Number(yearSelect.value);

    if (!make || !year) {
      result.innerHTML = `<div class="note"><strong>Select a make and year</strong><p>Choose both fields, then tap Find my port.</p></div>`;
      return;
    }

    const match = truckData.find((item) => item.make === make && item.year === year);
    if (!match) {
      result.innerHTML = `<div class="note warn"><strong>No matching truck found</strong><p>Try another make or year.</p></div>`;
      return;
    }

    result.innerHTML = resultMarkup(match, affiliateConfig);
  });
}

initLookup();
