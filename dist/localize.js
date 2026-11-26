/**
* @name olum-helpers
* @version 0.2.0
* @copyright 2026
* @author Eissa Saber
* @license MIT
*/

const STORAGE_KEY = "olum-lang";
const SWITCH_ATTR = "tolang";

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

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
  if (active)
    throw new Error("Localize: already set up -- create it once, at startup");
  active = this;

  const langs = Object.keys(dictionary);
  const supported = (lang) => typeof lang === "string" && has(dictionary, lang);
  if (!supported(fallback)) fallback = langs[0];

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
  root.lang = current;
  root.dir = rtl ? "rtl" : "ltr";

  const warned = new Set();
  const translate = (key, params) => {
    key = String(key);
    const own = dictionary[current];
    if (has(own, key)) return fill(String(own[key]), params);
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

  Object.defineProperty(String.prototype, "trans", {
    value: function (params) {
      return translate(String(this), params);
    },
    configurable: true,
    writable: true,
  });

  document.addEventListener("click", (e) => {
    const el =
      e.target instanceof Element && e.target.closest(`[${SWITCH_ATTR}]`);
    if (!el) return;
    e.preventDefault();
    this.set(el.getAttribute(SWITCH_ATTR));
  });
}

const t = (key, params) => {
  if (!active)
    throw new Error("Localize: create it before translating anything");
  return active.t(key, params);
};

export { Localize, t };
