import { readFile } from "node:fs/promises";
import path from "node:path";

const FILES = {
  j1708: "j1708.svg",
  j1939: "j1939.svg",
  rp1226: "rp1226.svg",
  "obd-ii": "obd-ii.svg",
  cab: "cab.svg",
  "cable-round": "cable-round.svg",
  "cable-square": "cable-square.svg",
  "cable-y": "cable-y.svg",
  mark: "mark.svg",
  tractor: "tractor.svg",
};

export async function loadArt(root) {
  const art = {};
  for (const [key, file] of Object.entries(FILES)) {
    art[key] = await readFile(path.join(root, "src/assets", file), "utf8");
  }
  return art;
}

export const ICONS = {
  book: "M12 6Q8 3 2 5v14q6 -2 10 1 4 -3 10 -1V5q-6 -2 -10 1v14",
  down: "M6 9l6 6 6 -6",
  search: "M17 10a7 7 0 1 1 -14 0 7 7 0 1 1 14 0M15 15l6 6",
  right: "M4 12h16m-7 -7 7 7 -7 7",
  left: "M20 12H4m7 -7 -7 7 7 7",
  up: "M12 20V4m-7 7 7 -7 7 7",
  plus: "M4 12h16M12 4v16",
  swap: "M3 7h17l-4 -4M21 17H4l4 4",
  check: "M4 13l5 5L20 6",
  pin: "M19.5 10Q19.5 15 12 22 4.5 15 4.5 10a7.5 7.5 0 0 1 15 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  plug: "M6 8h12v4a6 6 0 1 1 -12 0ZM4 8h16M9 3v5m6 -5v5M12 18v4",
  hint: "M22 12a10 10 0 1 1 -20 0 10 10 0 1 1 20 0ZM12 11v6m0 -10v.3",
};

export function icon(name) {
  return `<svg class="icon ${name}" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${ICONS[name]}"/></svg>`;
}
