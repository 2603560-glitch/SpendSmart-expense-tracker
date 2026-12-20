// Dark / light theme. Loaded in <head> so the right theme shows before the page paints.
(function () {
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  var theme = saved || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.setAttribute("data-bs-theme", theme);
})();

function updateThemeButton() {
  var btn = document.getElementById("themeToggle");
  if (!btn) return;
  var dark = document.documentElement.getAttribute("data-bs-theme") === "dark";
  btn.textContent = dark ? "\u2600\uFE0F" : "\uD83C\uDF19"; // sun or moon
  btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  btn.title = btn.getAttribute("aria-label");
}

document.addEventListener("DOMContentLoaded", function () {
  var btn = document.getElementById("themeToggle");
  updateThemeButton();
  if (btn) {
    btn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-bs-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      updateThemeButton();
    });
  }
});
