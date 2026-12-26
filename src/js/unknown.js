function initUnknownMatch() {
  const buttons = [...document.querySelectorAll("[data-pins]")];
  const verdict = document.getElementById("verdict");
  if (!buttons.length || !verdict) return;

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((item) => item.setAttribute("aria-pressed", item === button ? "true" : "false"));
      const template = document.getElementById(`match-${button.dataset.pins}`);
      if (!template) return;
      verdict.innerHTML = template.innerHTML;
      verdict.focus({ preventScroll: true });
      if (verdict.getBoundingClientRect().top > window.innerHeight * 0.48) {
        window.scrollBy(0, verdict.getBoundingClientRect().top - Math.min(200, window.innerHeight * 0.27));
      }
    });
  });
}

initUnknownMatch();
