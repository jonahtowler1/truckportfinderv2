const MAKE_ORDER = [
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

function makeSlug(make) {
  return make.toLowerCase().replaceAll("/", "-").replaceAll(" ", "-");
}

function displayMake(make) {
  return make === "Hino/Isuzu" ? "Hino / Isuzu" : make;
}

async function initLookup() {
  const form = document.getElementById("lookup-form");
  const makeSelect = document.getElementById("make");
  const yearSelect = document.getElementById("year");
  if (!form || !makeSelect || !yearSelect) return;

  let truckData = [];
  try {
    const response = await fetch("/data/truck-ports.json");
    truckData = await response.json();
  } catch {
    return;
  }

  const makes = [...new Set(truckData.map((item) => item.make))].sort((a, b) => {
    const ai = MAKE_ORDER.indexOf(a);
    const bi = MAKE_ORDER.indexOf(b);
    if (ai === -1 && bi === -1) return displayMake(a).localeCompare(displayMake(b));
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  makes.forEach((make) => {
    const option = document.createElement("option");
    option.value = make;
    option.textContent = displayMake(make);
    makeSelect.appendChild(option);
  });

  function fillYears() {
    const make = makeSelect.value;
    const years = [...new Set(
      truckData.filter((item) => !make || item.make === make).map((item) => item.year)
    )].sort((a, b) => b - a);
    const current = yearSelect.value;
    yearSelect.innerHTML = `<option value="" disabled selected>Select year</option>`;
    years.forEach((year) => {
      const option = document.createElement("option");
      option.value = String(year);
      option.textContent = String(year);
      yearSelect.appendChild(option);
    });
    if ([...yearSelect.options].some((option) => option.value === current)) {
      yearSelect.value = current;
    }
  }

  const savedMake = sessionStorage.getItem("tpf-make");
  const savedYear = sessionStorage.getItem("tpf-year");
  if (savedMake && makes.includes(savedMake)) makeSelect.value = savedMake;
  fillYears();
  if (savedYear) yearSelect.value = savedYear;

  makeSelect.addEventListener("change", () => {
    sessionStorage.setItem("tpf-make", makeSelect.value);
    fillYears();
  });
  yearSelect.addEventListener("change", () => {
    sessionStorage.setItem("tpf-year", yearSelect.value);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const make = makeSelect.value;
    const year = yearSelect.value;
    if (!make || !year) return;
    sessionStorage.setItem("tpf-make", make);
    sessionStorage.setItem("tpf-year", year);
    window.location.href = `/${makeSlug(make)}/${year}/`;
  });
}

initLookup();
