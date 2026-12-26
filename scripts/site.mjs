export const SITE_URL = "https://truckportfinder.com";
export const SITE_NAME = "Truck Port Finder";

export const MAKE_ORDER = [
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

export const PORTS = {
  "9-Pin J1939": {
    slug: "9-pin-j1939",
    name: "9-Pin J1939",
    shortName: "9-pin J1939",
    pins: 9,
    adapterRequired: false,
    recommendedAdapter: null,
    title: "9-Pin J1939 Diagnostic Port Guide",
    description:
      "How to spot a 9-pin J1939 truck diagnostic port, which trucks commonly use it, and when an ELD can plug in directly.",
  },
  "6-Pin J1708": {
    slug: "6-pin-j1708",
    name: "6-Pin J1708",
    shortName: "6-pin J1708",
    pins: 6,
    adapterRequired: true,
    recommendedAdapter: "6-Pin to 9-Pin",
    title: "6-Pin J1708 Diagnostic Port Guide",
    description:
      "How to identify a 6-pin J1708 truck diagnostic connector and which ELD adapter you need for a modern 9-pin device.",
  },
  "14-Pin": {
    slug: "14-pin",
    name: "14-Pin",
    shortName: "14-pin",
    pins: 14,
    adapterRequired: true,
    recommendedAdapter: "14-Pin to 9-Pin",
    title: "14-Pin Truck Diagnostic Port Guide",
    description:
      "How to spot a 14-pin heavy-duty diagnostic connector and when you need a 14-pin to 9-pin ELD adapter.",
  },
  OBDII: {
    slug: "obd-ii",
    name: "OBD-II 16-pin",
    shortName: "OBD-II",
    pins: 16,
    adapterRequired: true,
    recommendedAdapter: "OBDII to 9-Pin",
    title: "OBD-II 16-Pin Truck Diagnostic Port Guide",
    description:
      "How to identify a 16-pin OBD-II diagnostic port on light-duty and medium-duty trucks and which ELD adapter is typically required.",
  },
};

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function makeSlug(make) {
  return make.toLowerCase().replaceAll("/", "-").replaceAll(" ", "-");
}

export function displayMake(make) {
  return make === "Hino/Isuzu" ? "Hino / Isuzu" : make;
}

export function displayPort(portType) {
  if (portType === "OBDII") return "OBD-II 16-pin";
  if (portType === "Unknown") return "Not confirmed";
  return portType;
}

export function displayAdapter(adapter) {
  if (!adapter) return "None";
  if (adapter === "OBDII to 9-Pin") return "OBD-II to 9-Pin";
  return adapter;
}

export function indefiniteArticle(phrase) {
  return /^[aeiou]/i.test(String(phrase).trim()) ? "an" : "a";
}

export function isUnknown(row) {
  return row.portType === "Unknown" || row.adapterRequired === null;
}

export function canonical(path) {
  if (!path.startsWith("/")) path = `/${path}`;
  if (path !== "/" && !path.endsWith("/")) path += "/";
  return `${SITE_URL}${path === "/" ? "/" : path}`;
}

export function yearPath(make, year) {
  return `/${makeSlug(make)}/${year}/`;
}

export function makePath(make) {
  return `/${makeSlug(make)}/`;
}

export function portPath(portType) {
  const port = PORTS[portType];
  return port ? `/ports/${port.slug}/` : "/ports/";
}

export function affiliateHref(item, config) {
  if (!item) return "";
  if (item.url) return item.url;
  if (item.asin && config.amazonAssociateTag) {
    return `https://www.amazon.com/dp/${encodeURIComponent(item.asin)}?tag=${encodeURIComponent(config.amazonAssociateTag)}`;
  }
  return "";
}

export function affiliateEnabled(config) {
  const items = [
    ...Object.values(config.adapters || {}),
    ...(config.eldSolutions || []),
  ];
  return items.some((item) => Boolean(affiliateHref(item, config)));
}

export function lookForCopy(row) {
  if (isUnknown(row)) {
    return `The diagnostic port for this ${displayMake(row.make)} year is not confirmed yet. Sit in the cab, look under the dash on the driver's side, count the pins, and compare the connector with the port guides before you buy an adapter.`;
  }
  if (row.portType === "9-Pin J1939") {
    return "Look under the dash, often on the driver's side, for a round 9-pin connector. If you count nine pins in a circular Deutsch-style plug, most ELDs can connect directly.";
  }
  if (row.portType === "6-Pin J1708") {
    return "Look under the dash for a round 6-pin connector. If you count six pins, plan on a 6-pin to 9-pin adapter before plugging in a modern ELD.";
  }
  if (row.portType === "14-Pin") {
    return "Look under the dash for a larger round connector with 14 pins. Many newer heavy-duty trucks use this port, and most 9-pin ELDs need a 14-pin to 9-pin adapter.";
  }
  if (row.portType === "OBDII") {
    return "Look under the dash for a trapezoid 16-pin OBD-II port, similar to a passenger car. Most 9-pin ELDs need an OBD-II to 9-pin adapter.";
  }
  return "Check the connector in the cab and compare it with the port guides.";
}

export function groupTransitions(rows) {
  const sorted = [...rows].sort((a, b) => a.year - b.year);
  const groups = [];
  for (const row of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.portType === row.portType && last.adapterRequired === row.adapterRequired) {
      last.end = row.year;
      last.rows.push(row);
    } else {
      groups.push({
        portType: row.portType,
        adapterRequired: row.adapterRequired,
        recommendedAdapter: row.recommendedAdapter,
        start: row.year,
        end: row.year,
        rows: [row],
      });
    }
  }
  return groups;
}

export function pinDiagram(kind) {
  if (kind === "obd-ii") {
    const pins = [];
    for (let i = 0; i < 8; i += 1) {
      pins.push(`<circle cx="${28 + i * 14}" cy="38" r="3.2" fill="#1d1d1f"/>`);
      pins.push(`<circle cx="${28 + i * 14}" cy="58" r="3.2" fill="#1d1d1f"/>`);
    }
    return `<svg viewBox="0 0 140 96" role="img" aria-label="OBD-II 16-pin connector diagram">
      <path d="M18 18h104l10 18v42H8V36z" fill="#f5f5f7" stroke="#1d1d1f" stroke-width="3"/>
      ${pins.join("")}
    </svg>`;
  }

  const counts = { "6-pin-j1708": 6, "9-pin-j1939": 9, "14-pin": 14 };
  const count = counts[kind] || 9;
  const radius = kind === "14-pin" ? 34 : 28;
  const dots = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
    const cx = 60 + Math.cos(angle) * (radius - 12);
    const cy = 60 + Math.sin(angle) * (radius - 12);
    dots.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.4" fill="#1d1d1f"/>`);
  }
  return `<svg viewBox="0 0 120 120" role="img" aria-label="${count}-pin connector diagram">
    <circle cx="60" cy="60" r="${radius + 10}" fill="#f5f5f7" stroke="#1d1d1f" stroke-width="3"/>
    <circle cx="60" cy="60" r="${radius}" fill="none" stroke="#d2d2d7" stroke-width="2"/>
    ${dots.join("")}
  </svg>`;
}
