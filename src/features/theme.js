import { t } from "../core/i18n.js";

// O tema guardado manda; sem escolha anterior, vale o que está no HTML
// (o claro, desde 2026-12-06). Antes só o "light" era lido, e quem tinha
// escolhido o escuro perdia a escolha quando o padrão mudava.
export function readStoredTheme() {
  const root = document.documentElement;
  try {
    const guardado = localStorage.getItem("handsight-theme");
    if (guardado === "light" || guardado === "dark") {
      root.dataset.theme = guardado;
    }
  } catch {
    // Storage can be unavailable in private mode; the HTML default (light) stays.
  }
}

// O interruptor do tema, com o nome que depende do estado. O welcome tem o
// seu próprio botão (o mesmo desenho), e os dois passam por aqui.
export function bindThemeButton(button) {
  if (!button) return;
  const root = document.documentElement;

  function sync() {
    const isDark = root.dataset.theme !== "light";
    const label = t(isDark ? "theme.toLight" : "theme.toDark");
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  button.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try {
      localStorage.setItem("handsight-theme", root.dataset.theme);
    } catch {
      // ignore
    }
    sync();
  });

  // A language change rewrites every label the engine can reach; the theme
  // button rebuilds its own, because its wording depends on the theme state.
  document.addEventListener("handsight:locale", sync);

  sync();
}

export function initTheme() {
  readStoredTheme();
  bindThemeButton(document.getElementById("themeToggle"));
}
