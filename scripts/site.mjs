export const SITE_URL = "https://truckportfinder.com";
export const SITE_NAME = "Truck Port Finder";
export const OG_IMAGE = `${SITE_URL}/og.png`;
export const AMAZON_ASSOCIATE_STATEMENT = "As an Amazon Associate I earn from qualifying purchases.";
export const LEGAL_UPDATED = "December 26, 2026";

export const MAKE_ORDER = [
  "Freightliner",
  "Peterbilt",
  "Kenworth",
  "International",
  "Volvo",
  "Mack",
  "Western Star",
  "Hino",
  "Isuzu",
  "Light Duty",
];

export const HEAVY_MAKES = new Set([
  "Freightliner",
  "Peterbilt",
  "Kenworth",
  "International",
  "Volvo",
  "Mack",
  "Western Star",
]);

export const CAB_COPY = {
  Freightliner: {
    short: "Under the driver’s side dash, left of the steering column",
    long: "Look under the driver’s side dash, left of the steering column. That’s the primary diagnostic port.",
    rp1226: "On a Cascadia, look for the 14-Pin RP1226 connector on the passenger side of the center dash or behind the passenger lower dash panel. It isn’t in the driver’s footwell.",
  },
  Peterbilt: {
    short: "Driver’s side, near the kick panel",
    long: "Look under the driver’s side dash, near the left kick panel. That’s the primary diagnostic port.",
    rp1226: "Look behind a dash panel for the 14-Pin RP1226 accessory connector. It sits next to the primary diagnostic port and doesn’t replace it.",
  },
  Kenworth: {
    short: "Lower dash by the driver’s left knee",
    long: "Look under the driver’s side dash, near the left knee and kick panel. That’s the primary diagnostic port.",
    rp1226: "Look behind a dash panel for the 14-Pin RP1226 accessory connector. It sits next to the primary diagnostic port and doesn’t replace it.",
  },
  International: {
    short: "Driver’s side, below the dash",
    long: "Look under the driver’s side dash, from the steering column toward the door. That’s the primary diagnostic port.",
    rp1226: "Look behind a dash panel for the 14-Pin RP1226 accessory connector. It sits next to the primary diagnostic port and doesn’t replace it.",
  },
  Volvo: {
    short: "Driver’s left kick panel or under the driver’s dash",
    long: "Check the driver’s left kick panel or under the driver’s dash. That’s where the primary diagnostic port sits.",
    rp1226: "On 2025 and newer cabs, the 14-Pin RP1226 connector is at the top of the dash or behind the passenger dash panel. The primary diagnostic port stays in the driver’s left kick panel or under the driver’s dash.",
  },
  Mack: {
    short: "Driver’s left kick panel or under the driver’s dash",
    long: "Check the driver’s left kick panel or under the driver’s dash. That’s where the primary diagnostic port sits.",
    rp1226: "On 2025 and newer cabs, the 14-Pin RP1226 connector is at the top of the dash or behind the passenger dash panel. The primary diagnostic port stays in the driver’s left kick panel or under the driver’s dash.",
  },
  "Western Star": {
    short: "Driver’s side, under the dash",
    long: "Look under the driver’s side dash, near the left knee and steering column. That’s the primary diagnostic port.",
    rp1226: "Look behind a dash panel for the 14-Pin RP1226 accessory connector. It sits next to the primary diagnostic port and doesn’t replace it.",
  },
  Hino: {
    short: "Lower dash or driver’s kick panel",
    long: "Check the lower dash below the steering wheel and the driver’s side kick panel. There’s often a removable port cover.",
    rp1226: "From our data, Hino trucks use the primary diagnostic port. If you see an extra connector, check it with your ELD provider.",
  },
  Isuzu: {
    short: "Lower dash or driver’s kick panel",
    long: "Check the lower dash below the steering wheel and the driver’s side kick panel. There’s often a removable port cover.",
    rp1226: "From our data, Isuzu trucks use the primary diagnostic port. If you see an extra connector, check it with your ELD provider.",
  },
  "Light Duty": {
    short: "Under the dash, above the pedals",
    long: "Look under the driver’s side dash, just above the pedals or near the driver’s door. That’s the primary diagnostic port.",
    rp1226: "From our data, light-duty trucks use the primary diagnostic port. If you see an extra connector, check it with your ELD provider.",
  },
};

export const PORTS = {
  "9-Pin J1939": {
    slug: "9-pin-j1939",
    name: "9-Pin J1939",
    shortName: "9-pin J1939",
    pins: 9,
    shape: "Round",
    art: "j1939",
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
    shape: "Round",
    art: "j1708",
    adapterRequired: true,
    recommendedAdapter: "6-Pin to 9-Pin",
    title: "6-Pin J1708 Diagnostic Port Guide",
    description:
      "How to identify a 6-pin J1708 truck diagnostic connector and which ELD adapter you need for a modern 9-pin device.",
  },
  "14-Pin": {
    slug: "14-pin",
    name: "14-Pin RP1226",
    shortName: "14-pin RP1226",
    pins: 14,
    shape: "Rectangular",
    art: "rp1226",
    adapterRequired: true,
    recommendedAdapter: "14-Pin to 9-Pin",
    title: "14-Pin RP1226 Diagnostic Port Guide",
    description:
      "How to spot a 14-pin RP1226 connector and when a 9-pin ELD needs the matching harness.",
  },
  OBDII: {
    slug: "obd-ii",
    name: "16-Pin OBD-II",
    shortName: "16-pin OBD-II",
    pins: 16,
    shape: "Trapezoidal",
    art: "obd-ii",
    adapterRequired: true,
    recommendedAdapter: "OBDII to 9-Pin",
    title: "16-Pin OBD-II Truck Diagnostic Port Guide",
    description:
      "How to identify a 16-pin OBD-II diagnostic port and which ELD adapter is typically required.",
  },
  "16-Pin J1939": {
    slug: "16-pin-j1939",
    name: "16-Pin J1939 (Volvo/Mack)",
    shortName: "16-pin J1939",
    pins: 16,
    shape: "Trapezoidal",
    art: "obd-ii",
    adapterRequired: true,
    recommendedAdapter: "Volvo/Mack 16-Pin J1939 to 9-Pin",
    title: "16-Pin J1939 Volvo/Mack Diagnostic Port Guide",
    description:
      "How to identify the Volvo and Mack 16-pin J1939 diagnostic port and why a generic OBD-II cable will not work.",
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
  return make;
}

export function displayPort(portType) {
  if (portType === "OBDII") return "16-Pin OBD-II";
  if (portType === "14-Pin") return "14-Pin RP1226";
  if (portType === "16-Pin J1939") return "16-Pin J1939 (Volvo/Mack)";
  if (portType === "Unknown") return "Not confirmed";
  return portType;
}

export function displayAdapter(adapter) {
  if (!adapter) return "None";
  if (adapter === "OBDII to 9-Pin") return "OBD-II to 9-Pin";
  if (adapter === "14-Pin to 9-Pin") return "14-Pin RP1226 to 9-Pin";
  if (adapter === "Volvo/Mack 16-Pin J1939 to 9-Pin") return "Volvo/Mack 16-Pin J1939 to 9-Pin";
  return adapter;
}

export const ADAPTER_WHY = "Most heavy-duty ELDs come with a 9-pin cable, so you’ll need this adapter to plug into this truck.";

export function adapterBadge(adapterRequired) {
  return adapterRequired ? "Adapter needed for 9-pin ELDs" : "No adapter needed for most ELDs";
}

export function adapterSummary(adapterRequired) {
  return adapterRequired ? "adapter needed for 9-pin ELDs" : "no adapter needed for most ELDs";
}

export function sixteenPinMatchType(row) {
  return row.make === "Volvo" || row.make === "Mack" ? "16-Pin J1939" : "OBDII";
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

export function contactEmail(config) {
  const email = String(config?.contactEmail || "").trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "";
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

export function eraLabel(group) {
  const years = group.start === group.end
    ? String(group.start).slice(2)
    : `${String(group.start).slice(2)}–${String(group.end).slice(2)}`;
  if (isUnknown(group.rows[0])) return `${years} Check cab`;
  if (group.portType === "OBDII") return `${years} 16-pin`;
  if (group.portType === "16-Pin J1939") return `${years} 16-pin J1939`;
  if (group.portType === "14-Pin") return `${years} 14-pin`;
  if (group.portType === "6-Pin J1708") return `${years} 6-pin`;
  if (group.portType === "9-Pin J1939") return `${years} 9-pin`;
  return `${years} ${displayPort(group.portType)}`;
}

export function cabCopy(make, portType) {
  const copy = CAB_COPY[make] || CAB_COPY["Light Duty"];
  if (portType === "14-Pin") {
    return { short: "Alongside the primary diagnostic port", long: copy.rp1226 };
  }
  return { short: copy.short, long: copy.long };
}

export function rp1226Copy(make) {
  return (CAB_COPY[make] || CAB_COPY["Light Duty"]).rp1226;
}

export function yearFaqs(row) {
  const make = displayMake(row.make);
  const countPins = "Count every pin position on the face of the connector, including the empty ones. Skip the keyways and mounting tabs.";
  if (isUnknown(row)) {
    return [
      [`Is the ${row.year} ${make} diagnostic port confirmed?`, `No. The ${row.year} ${make} port isn’t confirmed here. Check the connector in the cab and match it to the 6-pin, 9-pin, or 16-pin faces.`],
      ["What if none of the three connectors match?", "Count the empty spots too. Two rows of seven means you should open the 14-Pin RP1226 guide."],
      ["How do I count the pins?", countPins],
    ];
  }
  if (row.portType === "9-Pin J1939") {
    return [
      ["Will any 9-pin ELD work?", row.greenType2 ? "This truck uses a green Type 2 9-pin socket at 500 kbps, so a modern ELD plugs in directly. If you’ve got an older black Type 1 cable, you’ll need a green cable or a Type 2-to-Type 1 adapter." : "Check the plug color, then confirm the data rate with your ELD provider. A 9-pin shape by itself doesn’t mean the ELD will talk to the truck."],
      ["What if my port looks different?", row.rp1226 ? "Match the socket to the port guides. A lot of these trucks also have a 14-Pin RP1226 accessory connector next to the primary diagnostic port. California Clean Truck Check still uses that primary port, not RP1226." : "Match the socket to the port guides. Some trucks have more than one connector, especially around a model-year change."],
      ["How do I count the pins?", countPins],
    ];
  }
  if (row.portType === "6-Pin J1708") {
    return [
      ["Will this work with any 9-pin ELD?", "The ELD has to read J1708. A 6-to-9-pin cable only changes the plug."],
      ["What if my port looks different?", "Match the socket to the port guides. Trucks built around a model-year change can have either connector, so check yours."],
      ["How do I count the pins?", countPins],
    ];
  }
  if (row.portType === "16-Pin J1939") {
    return [
      ["Will a generic OBD-II cable work?", "No. It looks like OBD-II, but this Volvo/Mack 16-pin port carries J1939 on pins 3 and 11. Standard OBD-II CAN uses pins 6 and 14."],
      ["What if my port looks different?", row.year === 2013 ? "Some 2013 Volvo and Mack trucks still have a 9-Pin J1939 port, so look at the connector before you order a cable." : "Match the socket to the port guides. Some models keep a separate 9-pin port, and a lot of newer trucks also have RP1226."],
      ["How do I count the pins?", countPins],
    ];
  }
  return [
    ["Will this work with any 9-pin ELD?", "Ask your ELD provider about the exact model and wiring. The connector shape alone can’t confirm it’ll work."],
    ["What if my port looks different?", "Match the socket to the port guides. Some trucks have a service port and a separate accessory connector."],
    ["How do I count the pins?", countPins],
  ];
}

export function makeFaqs(make, groups) {
  const name = displayMake(make);
  const summary = groups.map((group) => {
    const years = group.start === group.end ? `${group.start}` : `${group.start}–${group.end}`;
    return isUnknown(group.rows[0]) ? `${years}: check the cab` : `${years}: ${displayPort(group.portType)}`;
  }).join("; ");
  return [
    [`What diagnostic port does a ${name} use?`, `From our data, it depends on the year. ${summary}. Match the socket in the cab before you buy a cable.`],
    [`When did ${name} trucks change diagnostic ports?`, `Open a year from the list on this page. Each ${name} year page shows the port our data lists for that model year.`],
    ["Do I need an ELD adapter?", "Most heavy-duty ELDs come with a 9-pin cable, so a 9-Pin J1939 truck can often plug in directly. 6-Pin J1708, Volvo/Mack 16-Pin J1939, and 16-Pin OBD-II trucks need the matching harness. 14-Pin RP1226 is an accessory port that sits next to the diagnostic port."],
  ];
}

export function portFaqs(portType) {
  const port = PORTS[portType];
  return [
    [`How do I spot a ${port.name} connector?`, port.description],
    ["Does this port need an adapter for a 9-pin ELD?", port.adapterRequired ? `Usually yes. Most 9-pin ELDs need a ${displayAdapter(port.recommendedAdapter)} harness.` : "Usually no. A compatible 9-pin ELD can plug in directly after you confirm the socket."],
    ...(portType === "16-Pin J1939" ? [["Is this the same as OBD-II?", "No. The Volvo/Mack 16-pin port uses a trapezoid shape but carries J1939 on pins 3 and 11. A generic OBD-II cable will not work."]] : []),
    ...(portType === "14-Pin" ? [["Does RP1226 replace the diagnostic port?", "No. RP1226 sits alongside the primary diagnostic port and leaves that port free for a shop scan tool. California Clean Truck Check still uses the primary 9-pin or 16-pin diagnostic port."]] : []),
    ["How do I count the pins?", "Count every position on the connector face, including empty cavities. Ignore keyways and locking tabs."],
  ];
}

export function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}
