(() => {
  let theme;
  try { theme = localStorage.getItem("bloom-theme"); } catch {}
  document.documentElement.dataset.theme = theme === "night" || (!theme && matchMedia("(prefers-color-scheme: dark)").matches) ? "night" : "day";
})();
