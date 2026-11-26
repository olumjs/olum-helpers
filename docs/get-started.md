---
title: Get Started
group: Getting Started
order: 10
---

Olum Helpers is a small set of browser helpers: a `$` selector, event shortcuts, a smooth height toggle, string methods, dev-only logging, translations and `origin`, a `fetch` with timeouts and progress.

## Install

```bash
npm install olum-helpers
```

## Import

Import it once, in your app's entry file:

```js title="app.js"
import helpers from "olum-helpers";

const { $, debug, emit, origin, Localize, t } = helpers;
```

That one import also adds a few methods to built-in objects. They work everywhere in your app after it, with nothing else to import:

| Added to | Methods |
|----------|---------|
| elements, `document`, `window` | [`.on()`, `.off()`](/docs/events) |
| elements | [`.toggle()`](/docs/toggle) |
| strings | [`.upper()`, `.lower()`, `.cap()`](/docs/strings) |
| strings (once [`Localize`](/docs/translations) is created) | [`.trans()`](/docs/translations#translate-text) |

```js title="app.js"
import helpers from "olum-helpers";

const { $ } = helpers;

$("button").on("click", () => $(".panel").toggle());
console.log("hello world".cap()); // "Hello World"
```

## What's inside

| Helper | What it does | Page |
|--------|--------------|------|
| `$` | Short `querySelector` / `querySelectorAll` | [$ Selector](/docs/selector) |
| `.on()`, `.off()`, `emit` | Add and remove listeners, send your own events | [Events](/docs/events) |
| `.toggle()` | Slide an element open or closed | [Toggle Height](/docs/toggle) |
| `.upper()`, `.lower()`, `.cap()` | Change a string's case | [String Methods](/docs/strings) |
| `debug` | `console.log` that only logs on `localhost` | [debug](/docs/debug) |
| `Localize`, `t`, `.trans()` | Translate your interface, right-to-left included | [Translations](/docs/translations) |
| `origin` | `fetch` plus timeout, upload and download progress | [HTTP Requests](/docs/origin) |

## Good to know

- Import it **before** any code that uses `.on()`, `.toggle()` or the string methods. Your entry file is the safe place.
- It's for the **browser** only. It adds methods to `Element` and `window` as soon as it's imported, so importing it in Node (server-side rendering, tests without a DOM) throws.
- Every helper is plain JavaScript on top of the browser's own APIs. You can mix them freely with `querySelector`, `addEventListener` and `fetch`.
