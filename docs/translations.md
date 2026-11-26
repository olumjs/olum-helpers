---
title: Translations
group: Translations
order: 70
---

`Localize` translates your interface: give it one dictionary per language, then use `"key".trans()` or `t("key")` wherever you show text.

```js title="app.js"
import helpers from "olum-helpers";

const { Localize } = helpers;

new Localize(
  {
    en: { title: "Welcome", greeting: "Hello, {name}!" },
    ar: { title: "أهلا بك", greeting: "مرحبا، {name}!" },
  },
  ["ar"],
);

"title".trans();                      // "Welcome" or "أهلا بك"
"greeting".trans({ name: "Mary" });   // "Hello, Mary!"
```

## Dictionaries

One object per language, all using **the same keys**. Keeping each language in its own file is easiest to manage:

```js title="locales/en.js"
export default {
  title: "Welcome",
  greeting: "Hello, {name}!",
  cartCount: "You have {count} items",
};
```

```js title="locales/ar.js"
export default {
  title: "أهلا بك",
  greeting: "مرحبا، {name}!",
  cartCount: "لديك {count} عناصر",
};
```

```js title="app.js"
import helpers from "olum-helpers";
import en from "./locales/en.js";
import ar from "./locales/ar.js";

const { Localize } = helpers;

const i18n = new Localize({ en, ar }, ["ar"], "en");
```

`new Localize(dictionary, rtlLangs, fallback)` takes:

| Argument | What it is | Default |
|----------|------------|---------|
| `dictionary` | `{ en: {...}, ar: {...} }`, at least one language | (required) |
| `rtlLangs` | languages written right to left, like `["ar", "he"]` | `[]` |
| `fallback` | the language to use when nothing else matches | `"en"`, or the first language if there's no `en` |

## Translate text

There are two ways to translate, and they give the same result:

```js title="app.js"
import helpers from "olum-helpers";

const { t } = helpers;

"title".trans();                       // on any string
t("title");                            // or as a function
"greeting".trans({ name: "Mary" });    // "Hello, Mary!"
t("cartCount", { count: 3 });          // "You have 3 items"
```

`{name}` in a translation is filled from the object you pass. A placeholder with no value stays as written (`"Hello, {name}!"`), so a gap is easy to spot.

:::warn
Create `Localize` **before** translating anything. `t()` throws until it exists, and `.trans()` isn't on strings until then.
:::

## Switch language

Give any element a `tolang` attribute. Clicking it switches to that language:

```html title="index.html"
<a href="#" tolang="en">English</a>
<a href="#" tolang="ar">العربية</a>
<button tolang="ar"><span>🇪🇬</span> العربية</button>
```

From code, call `set`:

```js title="app.js"
i18n.set("ar");
```

Switching **saves** the choice and **reloads** the page, so every piece of text is shown again in the new language. Switching to the language already in use does nothing, and an unknown one only logs a warning.

## Which language is picked

When the page loads, `Localize` uses the first of these it has a dictionary for:

1. The language the visitor **chose last time** (saved in `localStorage` as `olum-lang`).
2. The **browser's** languages, in order. `ar-EG` counts as `ar`, and `zh-TW` is tried whole first.
3. The **fallback**.

## Right-to-left languages

For a language listed in `rtlLangs`, `Localize` sets `<html dir="rtl">`. It always sets `<html lang="...">` to the current language too, which picks the right fonts and screen-reader voice.

Write your CSS so it follows `dir` by itself:

```css title="style.css"
/* ✓ flips by itself in right-to-left */
.card { margin-inline-start: 16px; text-align: start; }

/* ✗ stays on the left in Arabic too */
.card { margin-left: 16px; text-align: left; }

/* or target one direction */
[dir="rtl"] .arrow { transform: scaleX(-1); }
```

## Missing translations

A key missing from the current language doesn't break the page:

- The console warns **once** per key: `Localize: "title" is missing from "ar"`.
- The text from the **fallback** language is shown instead.
- If the fallback doesn't have it either, the **key itself** is shown.

## The Localize object

| Property | What it is |
|----------|------------|
| `i18n.lang` | the current language, like `"ar"` |
| `i18n.rtl` | `true` when the current language is right to left |
| `i18n.langs` | every language in the dictionary, like `["en", "ar"]` |
| `i18n.t(key, params)` | same as `t()` |
| `i18n.set(lang)` | switch language (saves and reloads) |

## Good to know

- Create it **once**, at startup. A second `new Localize(...)` throws.
- Always use `new`: `Localize({...})` without it throws.
- Switching reloads the page, so anything typed into a form and not saved is lost.
- Translations can be numbers too. They're turned into strings.
