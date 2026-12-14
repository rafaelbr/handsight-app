// Thin wrapper around the Web Speech API. Speech is optional: every piece of
// information is also available as a tone or in the aria-live regions.

// The list of voices arrives asynchronously: on a cold start the first calls
// often see an empty window.speechSynthesis.getVoices(), and the browser then
// picks whatever it likes. Caching it (and refreshing on voiceschanged) means
// the same request always gets the same voice, and that it is the one chosen
// here instead of an accident.
let cachedVoices = [];
let voicesChecked = false;

// O VOLUME DA VOZ.
//
// Um factor único, de 0 a 1, que multiplica tudo o que é falado. Vive aqui, no
// motor da fala, e não em cada chamada: todas as frases passam por `speak`, e
// todas levam o mesmo volume. O cursor vive no painel de Orientação por voz,
// e o valor fica guardado pela ligação do painel (sonifier.js).
//
// De fábrica, 0,75 (75%): o mesmo número do tom, e os dois juntos soam
// equilibrados - a voz ouve-se por cima do tom sem o abafar. Quem quiser
// outro equilíbrio mexe no cursor, e o valor fica guardado.
let voiceVolume = 0.75;

/** O volume da voz, de 0 a 1. */
export function getVoiceVolume() {
  return voiceVolume;
}

/** Muda o volume da voz. As frases seguintes já saem com o valor novo. */
export function setVoiceVolume(value) {
  const numero = Number(value);
  voiceVolume = Number.isFinite(numero) ? Math.max(0, Math.min(1, numero)) : 0.75;
  return voiceVolume;
}

export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function refreshVoices() {
  if (!speechSupported()) return cachedVoices;
  try {
    cachedVoices = [...window.speechSynthesis.getVoices()];
    voicesChecked = cachedVoices.length > 0;
  } catch {
    // A browser may refuse the list; the speech still works, with the default
    // voice for the language.
  }
  return cachedVoices;
}

// Called once at startup so the list is there before the first utterance.
export function initSpeech() {
  if (!speechSupported()) return;
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener?.("voiceschanged", refreshVoices);
  } catch {
    // ignore
  }
}

function familyOf(lang) {
  return String(lang || "").toLowerCase().split(/[-_]/)[0];
}

// The voice that speaks a language. An exact match wins (pt-BR before pt), then
// a local one: a local voice starts immediately and keeps working with no
// network, which is also why it sounds different from a network voice — engines
// have their own baseline speed, and the rate set by the app is a multiplier on
// it, not an absolute words-per-minute.
export function voiceFor(lang) {
  if (!voicesChecked) refreshVoices();
  if (!cachedVoices.length) return null;

  const wanted = familyOf(lang);
  const same = cachedVoices.filter((v) => familyOf(v.lang) === wanted);
  if (!same.length) return null;

  const exact = same.find(
    (v) => String(v.lang).toLowerCase() === String(lang).toLowerCase(),
  );
  if (exact) return exact;

  const local = same.find((v) => v.localService);
  if (local) return local;

  return same[0];
}

export function speak(text, options = {}) {
  if (!text || !speechSupported()) return false;

  const {
    lang = "en-US",
    rate = 1.05,
    pitch = 1,
    volume = 1,
    onend = null,
    onerror = null,
  } = options;

  try {
    const synth = window.speechSynthesis;
    // Cancel only when there is something to cancel.
    //
    // In Chrome `cancel()` is asynchronous: the engine has to process it
    // before the next utterance can start, and that wait is paid by the
    // phrase that follows. A cancel with nothing to stop still costs tens of
    // milliseconds - and the app cancels twice on every interruption (once to
    // cut the sentence, once here), so the second one was pure delay.
    if (synth.speaking || synth.pending) synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;
    // O volume da chamada e o volume global da voz multiplicam-se: quem
    // pedir uma frase mais baixa continua a respeitar o cursor do painel.
    utterance.volume = Math.max(0, Math.min(1, volume * voiceVolume));

    // Without a voice, the browser picks one — and the pick can change between
    // calls, which makes the same sentence sound different from one moment to
    // the next.
    const voice = options.voice || voiceFor(lang);
    if (voice) utterance.voice = voice;

    utterance.onend = () => onend?.();
    utterance.onerror = () => onerror?.();
    synth.speak(utterance);
    return true;
  } catch {
    onerror?.();
    return false;
  }
}

export function stopSpeech() {
  if (!speechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}