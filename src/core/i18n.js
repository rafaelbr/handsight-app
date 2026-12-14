// Locale engine.
//
// English is the source language and lives where it always lived: in the HTML
// and in the JS that writes to the DOM. Every other language is a single data
// file (locales/pt.js, locales/es.js) with a flat map from the English string to
// the translation. Nothing is machine translated and no service is called.
//
// Two lookup groups:
//
//   text    keyed by the English string itself, applied to text nodes and to
//           the aria-label / title / placeholder attributes. Walking the DOM is
//           what makes ~190 UI strings work without adding a data attribute to
//           every node: the English text in the markup *is* the key.
//   msg     keyed by a short id, with {placeholders}, for everything JS writes
//           at runtime (status messages, spoken guidance, aria-valuetext...).
//
// Switching never needs a snapshot: a value is resolved to its English key (it
// is either a key already, or a translation of the current language), and the
// target language is looked up from there. That makes en -> pt -> es -> en a
// round trip with no state to keep and no drift.

import en from "./locales/en.js";
import pt from "./locales/pt.js";
import es from "./locales/es.js";

export const LOCALE_ORDER = ["en", "pt", "es"];

// English is the default: a visitor with no stored choice gets it, and it is
// the language every other locale is keyed off.
export const DEFAULT_LANG = "en";

const DICTS = { en, pt, es };
const STORAGE_KEY = "handsight-lang";
const TRANSLATED_ATTRS = ["aria-label", "title", "placeholder"];

let current = "en";
// Every English string any dictionary knows, and the reverse of every other
// language, so a node holding a translation can be traced back to its English
// key whichever language wrote it. A document written in Portuguese and read by
// Spanish has to be readable too, or the round trip loses text.
const englishKeys = new Set();
const reverseKeys = new Map();

function buildIndexes() {
  englishKeys.clear();
  reverseKeys.clear();

  for (const code of LOCALE_ORDER) {
    const dict = DICTS[code];
    if (!dict) continue;
    for (const key of Object.keys(dict.text || {})) englishKeys.add(key);
  }

  for (const code of LOCALE_ORDER) {
    if (code === "en") continue;
    const dict = DICTS[code];
    if (!dict) continue;
    for (const [english, translated] of Object.entries(dict.text || {})) {
      // First entry wins: two English strings sharing a translation is harmless,
      // because both map back to the same target anyway.
      if (!reverseKeys.has(translated)) reverseKeys.set(translated, english);
    }
  }
}

// A node may hold English, a translation of any language, or something that is
// not translatable at all (a number, a percentage, a musical note).
function englishOf(value) {
  if (englishKeys.has(value)) return value;
  return reverseKeys.get(value) || null;
}

function fill(template, vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

// Short message lookup. Entries can be a plain string or {one, other} when the
// wording depends on a count, which covers Portuguese and Spanish plurals.
export function t(key, vars) {
  const entry = DICTS[current]?.msg?.[key] ?? DICTS.en?.msg?.[key];
  if (entry === undefined) {
    reportMissing(`msg:${key}`);
    return key;
  }

  if (typeof entry === "string") return fill(entry, vars);

  const count = Number(vars?.n);
  const template = count === 1 ? entry.one : entry.other;
  return fill(template ?? entry.other, vars);
}

export function translateClass(name) {
  const direto = DICTS[current]?.classes?.[name];
  if (direto) return direto;

  // "Region 1", "Region 2"...: o nome genérico é traduzido e o número fica.
  const numerada = /^(\D+)\s+(\d+)$/.exec(name);
  if (numerada) {
    const base = DICTS[current]?.classes?.[numerada[1]];
    if (base) return `${base} ${numerada[2]}`;
  }

  return name;
}

// The same map the DOM walk uses, for markup JS builds itself: an element
// created after the page loaded has to be born in the active language, not
// waiting for the next switch to be translated.
export function text(english) {
  const value = DICTS[current]?.text?.[english];
  if (value === undefined) {
    reportMissing(`js:${english.slice(0, 60)}`);
    return english;
  }
  return value;
}

export function translateColour(name) {
  return DICTS[current]?.colours?.[name] || name;
}

export function currentLang() {
  return current;
}

// The native name of a locale, for the switcher button that announces where it
// is going next.
export function localeLabel(code) {
  return DICTS[code]?.label || code;
}

export function localeShort(code) {
  return DICTS[code]?.short || code.toUpperCase();
}

export function htmlLang() {
  return DICTS[current]?.htmlLang || "en";
}

export function speechLang() {
  return DICTS[current]?.speechLang || "en-US";
}

export function numberLocale() {
  return DICTS[current]?.numberLocale || "en-US";
}

// Portuguese and Spanish write 0,5 where English writes 0.5, so every number the
// interface shows is formatted through here.
// O formatador fica em cache por "idioma:decimais": construir um
// Intl.NumberFormat e caro, e a mascara ao vivo chama isto dezenas de vezes
// por quadro - o valor era sempre o mesmo objeto novo deitado fora.
const formatadores = new Map();

export function formatNumber(value, decimals = 0) {
  const number = Number(value);
  const safe = Number.isFinite(number) ? number : 0;
  const chave = `${numberLocale()}:${decimals}`;
  let formatter = formatadores.get(chave);
  if (!formatter) {
    formatter = new Intl.NumberFormat(numberLocale(), {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    formatadores.set(chave, formatter);
  }
  return formatter.format(safe);
}

export function nextLang() {
  const index = LOCALE_ORDER.indexOf(current);
  const next = LOCALE_ORDER[(index + 1) % LOCALE_ORDER.length];
  return next;
}

// Writes a value into a text node without eating the whitespace that keeps the
// markup spaced, so "Levels " before a nested span keeps its trailing space.
function writeText(node, raw, value) {
  const lead = raw.match(/^\s*/)[0];
  const trail = raw.match(/\s*$/)[0];
  node.nodeValue = lead + value + trail;
}

const missing = new Set();

function reportMissing(what) {
  missing.add(what);
  if (import.meta.env?.DEV) console.warn(`[i18n] missing translation: ${what}`);
}

// The whole DOM pass. Only nodes whose value resolves to a known English string
// are touched, so numbers, note names and anything dynamic are left alone.
// A subtree marked with data-i18n-skip keeps its own text: the language
// selector lists its languages in their own names, which must never be
// translated back and forth.
function isSkipped(node) {
  let el = node.parentElement;
  while (el) {
    if (el.hasAttribute("data-i18n-skip")) return true;
    el = el.parentElement;
  }
  return false;
}

function applyToDom(lang) {
  const dict = DICTS[lang];
  if (!dict) return;

  if (lang === "en") {
    // English is the source: put the keys back and stop.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (isSkipped(node)) continue;
      const value = node.nodeValue;
      const english = englishOf(value.trim());
      if (english && english !== value) writeText(node, value, english);
    }
    for (const element of document.querySelectorAll("*")) {
      if (element.hasAttribute("data-i18n-skip")) continue;
      for (const attr of TRANSLATED_ATTRS) {
        const value = element.getAttribute(attr);
        if (!value) continue;
        const english = englishOf(value);
        if (english && english !== value) element.setAttribute(attr, english);
      }
    }
    return;
  }

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (isSkipped(node)) continue;
    const value = node.nodeValue;
    const english = englishOf(value.trim());
    if (!english) continue;

    const translated = dict.text[english];
    if (translated === undefined) {
      reportMissing(`text:${english.slice(0, 60)}`);
      continue;
    }
    if (translated !== value) writeText(node, value, translated);
  }

  for (const element of document.querySelectorAll("*")) {
    if (element.hasAttribute("data-i18n-skip")) continue;
    for (const attr of TRANSLATED_ATTRS) {
      const value = element.getAttribute(attr);
      if (!value) continue;
      const english = englishOf(value);
      if (!english) continue;

      const translated = dict.text[english];
      if (translated === undefined) {
        reportMissing(`${attr}:${english.slice(0, 60)}`);
        continue;
      }
      element.setAttribute(attr, translated);
    }
  }
}

// Applies a language to the document and lets every module refresh the values it
// renders itself (readouts, live regions, badges). The event is the only
// coupling: modules keep ownership of their own text.
export function setLang(code, { persist = true } = {}) {
  const lang = DICTS[code] ? code : DEFAULT_LANG;
  current = lang;
  buildIndexes();

  applyToDom(lang);

  const dict = DICTS[lang];
  document.documentElement.lang = dict.htmlLang;
  const title = t("doc.title");
  if (title && title !== "doc.title") document.title = title;

  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage can be unavailable in private mode; the choice just resets.
    }
  }

  document.dispatchEvent(
    new CustomEvent("handsight:locale", { detail: { lang } }),
  );
  return lang;
}

export function cycleLang() {
  return setLang(nextLang());
}

// Re-applies the current language to the whole document. Modules that build
// markup after the page loaded call this once, so their content is translated
// without waiting for the user to touch the switcher.
export function refreshLocale() {
  return setLang(current, { persist: false });
}

export function missingTranslations() {
  return [...missing];
}

// The languages the browser asks for, best first. navigator.languages is the
// whole preference list; the single navigator.language is the fallback for
// browsers that do not expose the list.
function browserLanguages() {
  const list = Array.isArray(navigator.languages)
    ? navigator.languages.slice()
    : [];
  if (navigator.language) list.push(navigator.language);

  return list
    .map((tag) => String(tag || "").trim().toLowerCase())
    .filter(Boolean);
}

// The first language the user asks for that this build can speak. The primary
// subtag is what matters: pt-BR, pt-PT and pt are all Portuguese here, and a
// language nobody wrote a dictionary for falls through to the next one.
function detectLang() {
  for (const tag of browserLanguages()) {
    const primary = tag.split(/[-_]/)[0];
    if (DICTS[primary]) return primary;
  }
  return DEFAULT_LANG;
}

// Reads the stored choice once, before any module paints its text, so a
// returning visitor never sees the wrong language. A visitor who never chose
// anything gets the language of their own browser.
export function initI18n() {
  buildIndexes();

  let stored = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    // ignore
  }

  // The stored choice is an explicit one: it wins over the browser. When there
  // is none, the detected language is used, without being written back — the
  // next visit asks the browser again, so the choice is never guessed for good.
  const lang = DICTS[stored] ? stored : detectLang();
  current = lang;
  buildIndexes();

  if (lang !== "en") setLang(lang, { persist: false });

  return lang;
}