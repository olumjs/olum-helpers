---
title: Quick Reference
group: Reference
order: 110
---

Every Olum Helpers method on one page: selector, events, toggle, strings, debug, translations and `origin`.

```js title="cheatsheet.js"
// IMPORT (once, in your entry file; also adds .on/.off/.toggle/.upper/.lower/.cap)
import helpers from "olum-helpers";
const { $, debug, emit, origin, Localize, t } = helpers;

// $ SELECTOR
$(".item");                     // first match, or null
$(".item", true);               // every match, as an array ([] when none)
$(el).get("a");                 // first <a> inside el
$(el).get("a", true);           // every <a> inside el
$(".maybe")?.on("click", fn);   // safe when it might be missing

// EVENTS (elements, document, window)
el.on("click", fn);
el.off("click", fn);                        // same function as on()
document.on("keydown", fn, true);           // capture
window.on("scroll", fn, { passive: true }); // options object
emit("cart:updated", { count: 3 });         // always sent on window
window.on("cart:updated", (e) => e.detail.count);

// TOGGLE (slide height; no vertical padding on el itself)
el.toggle();                    // 0.3s
el.toggle(0.8);                 // 0.8s
// start closed: style="height: 0; overflow: hidden"

// STRINGS
"hello world".upper();          // "HELLO WORLD"
"HELLO WORLD".lower();          // "hello world"
"hELLO wORLD".cap();            // "Hello World"

// DEBUG (logs only on localhost / 127.0.0.1)
debug(value);                   // console.log
debug(value, "warn");           // any console method: warn, error / err, info, table, trace…
debug(["a", b, 3]);             // array → several arguments
debug([[1, 2, 3]]);             // log an array itself
promise.then(debug);

// TRANSLATIONS (create once, before translating)
const i18n = new Localize({ en, ar }, ["ar"], "en");  // dictionaries, right-to-left, fallback
"title".trans();                // or t("title")
"greeting".trans({ name: "Mary" });                   // "Hello, {name}!" → "Hello, Mary!"
i18n.set("ar");                 // saves + reloads
i18n.lang; i18n.rtl; i18n.langs;
// <a href="#" tolang="ar">العربية</a>   click to switch

// ORIGIN (fetch syntax, always resolves to a Response)
const res = await origin("/api/users");
if (!res.ok) throw new Error(`HTTP ${res.status}`);   // 404 / 500 don't reject
await res.json();

await origin("/api/users", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Mary" }),
  credentials: "include",
});

await origin(url, { timeout: 5000 });                 // ms → TimeoutError
await origin(url, { signal: controller.signal });     // controller.abort() → AbortError

await origin(url, {
  method: "POST",
  body: formData,                                     // no Content-Type for FormData
  onUploadProgress: ({ loaded, total, percentage }) => {},   // percentage: 0-100 or null
  onDownloadProgress: ({ loaded, total, percentage }) => {},
});

await origin("./data.json");    // file:// pages (Cordova, Electron) work too

// ✗ progress + fetch-only option → TypeError
// (Request object, ReadableStream body, credentials "omit", redirect, mode, cache,
//  referrer, referrerPolicy, integrity, keepalive, priority)
```

## Where to read more

| Topic | Page |
|-------|------|
| Installing and importing | [Get Started](/docs/get-started) |
| `$` and `.get()` | [$ Selector](/docs/selector) |
| `on`, `off`, `emit` | [Events](/docs/events) |
| `.toggle()` | [Toggle Height](/docs/toggle) |
| `.upper()`, `.lower()`, `.cap()` | [String Methods](/docs/strings) |
| `debug` | [debug](/docs/debug) |
| `Localize`, `t`, `.trans()` | [Translations](/docs/translations) |
| `origin` | [HTTP Requests](/docs/origin) |
| Progress callbacks | [Upload & Download Progress](/docs/progress) |
| Sharing data with `emit` | [Share Data Between Components](/docs/share-data) |
