function makeSlug(make) {
  return make.toLowerCase().replaceAll("/", "-").replaceAll(" ", "-");
}

function readSession(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {}
}

function optionValues(select) {
  return [...select.options].map((option) => option.value).filter(Boolean);
}

function initLookup() {
  const form = document.getElementById("lookup-form");
  const makeSelect = document.getElementById("make");
  const yearSelect = document.getElementById("year");
  if (!form || !makeSelect || !yearSelect) return;

  const makes = optionValues(makeSelect);
  const years = optionValues(yearSelect);

  const savedMake = readSession("tpf-make");
  const savedYear = readSession("tpf-year");
  if (savedMake && makes.includes(savedMake)) makeSelect.value = savedMake;
  if (savedYear && years.includes(savedYear)) yearSelect.value = savedYear;

  makeSelect.addEventListener("change", () => {
    writeSession("tpf-make", makeSelect.value);
  });
  yearSelect.addEventListener("change", () => {
    writeSession("tpf-year", yearSelect.value);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const make = makeSelect.value;
    const year = yearSelect.value;
    if (!make || !year) return;
    writeSession("tpf-make", make);
    writeSession("tpf-year", year);
    window.location.href = `/${makeSlug(make)}/${year}/`;
  });
}

initLookup();
