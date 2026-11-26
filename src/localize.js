// Which language the interface speaks. One dictionary per language, keyed by
// the same ids:
//
//   new Localize({ en: { olum: "olumjs" }, ar: { olum: "اولوم" } }, ["ar"]);
//   "olum".trans(); // "اولوم" once Arabic is chosen
//
// The choice is the device's, like the theme, so it lives under a plain key
// rather than a personalKey. Changing it reloads the page: every string was
// translated as its component rendered, and starting again is the one way to
// be sure none of the old language survives -- the same reason signing in does.

const STORAGE_KEY = "olum-lang";
// Anything that should switch the language when clicked: <a tolang="ar">.
const SWITCH_ATTR = "tolang";

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

// "Hello, {name}" with { name: "Mary" } -> "Hello, Mary". A placeholder with
// nothing to fill it is left as written, so the gap is visible rather than
// silently becoming "undefined".
const fill = (text, params) =>
  params
    ? text.replace(/\{(\w+)\}/g, (whole, name) =>
        has(params, name) ? String(params[name]) : whole
      )
    : text;

let active = null;

function Localize(dictionary, rtlLangs = [], fallback = "en") {
  if (!(this instanceof Localize))
    throw new Error("can't invoke 'Localize' without 'new' keyword");
  if (
    !dictionary ||
    typeof dictionary !== "object" ||
    !Object.keys(dictionary).length
  ) {
    throw new Error("Localize: the dictionary needs at least one language");
  }
  // Only one instance owns the page: a second would add a second click
  // listener and leave two dictionaries arguing over String.prototype.
  if (active)
    throw new Error("Localize: already set up -- create it once, at startup");
  active = this;

  const langs = Object.keys(dictionary);
  const supported = (lang) => typeof lang === "string" && has(dictionary, lang);
  if (!supported(fallback)) fallback = langs[0];

  // What they chose last time, else what the browser asks for ("ar-EG" counts
  // as "ar"), else the fallback. A saved language this build no longer ships
  // falls through rather than leaving every string untranslated.
  // Tried whole first ("zh-TW" -> "zh-tw"), then by its language ("ar-EG" ->
  // "ar"), then by the alias a browser may use for a dictionary's id.
  const browser = (navigator.languages || [navigator.language]).flatMap(
    (tag) => {
      const whole = String(tag || "").toLowerCase();
      const base = whole.split("-")[0];
      const alias = { nb: "no", nn: "no", iw: "he", zh: "zh-cn", jp: "ja" }[
        base
      ];
      return [whole, base, alias];
    }
  );
  const current =
    [localStorage.getItem(STORAGE_KEY), ...browser].find(supported) || fallback;

  const rtl = rtlLangs.indexOf(current) !== -1;
  const root = document.documentElement;
  // `dir` is what the browser lays text out by, and what Tailwind's rtl:/ltr:
  // variants key off; `lang` picks the right fonts, hyphenation and voice.
  root.lang = current;
  root.dir = rtl ? "rtl" : "ltr";

  const warned = new Set();
  const translate = (key, params) => {
    key = String(key);
    const own = dictionary[current];
    if (has(own, key)) return fill(String(own[key]), params);
    // A key missing from one language is a gap to fix, not a reason to show
    // the reader an error: say it once in the console and use the fallback's
    // wording, or the key itself when even that is missing.
    if (!warned.has(key)) {
      warned.add(key);
      console.warn(`Localize: "${key}" is missing from "${current}"`);
    }
    const base = dictionary[fallback];
    return fill(has(base, key) ? String(base[key]) : key, params);
  };

  this.lang = current;
  this.rtl = rtl;
  this.langs = langs;
  this.t = translate;
  this.set = (lang) => {
    if (!supported(lang))
      return console.warn(`Localize: no dictionary for "${lang}"`);
    if (lang === current) return;
    localStorage.setItem(STORAGE_KEY, lang);
    location.reload();
  };

  // A regular function so `this` is the string; String() unboxes it, since
  // outside strict mode `this` is a String object and would never === a key.
  // Not enumerable, so `for...in` over a string doesn't pick it up.
  Object.defineProperty(String.prototype, "trans", {
    value: function (params) {
      return translate(String(this), params);
    },
    configurable: true,
    writable: true,
  });

  document.addEventListener("click", (e) => {
    // closest(), because the click usually lands on the label inside the link
    const el =
      e.target instanceof Element && e.target.closest(`[${SWITCH_ATTR}]`);
    if (!el) return;
    e.preventDefault();
    this.set(el.getAttribute(SWITCH_ATTR));
  });
}

// The page's translator, for code that would rather not call through
// String.prototype: t("olum"), t("greeting", { name }).
const t = (key, params) => {
  if (!active)
    throw new Error("Localize: create it before translating anything");
  return active.t(key, params);
};

export { Localize, t };
