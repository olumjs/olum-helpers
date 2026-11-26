---
title: "Events: on, off & emit"
group: DOM
order: 30
---

`on` and `off` are short names for `addEventListener` and `removeEventListener`, and `emit` sends your own events with data attached.

```js title="app.js"
const button = $("button");
const save = () => console.log("saved");

button.on("click", save);    // same as button.addEventListener("click", save)
button.off("click", save);   // same as button.removeEventListener("click", save)
```

## Where on and off work

On **elements**, **`document`** and **`window`**:

```js title="app.js"
$(".menu").on("click", openMenu);
document.on("keydown", (e) => e.key === "Escape" && closeMenu());
window.on("resize", layout);
```

Always write `window.on(...)`, never a bare `on(...)`:

```js title="app.js"
window.on("resize", layout);   // ✓
on("resize", layout);          // ✗ TypeError: `this` is undefined
```

Other things that send events (`AbortSignal`, `WebSocket`, `matchMedia(...)`, `XMLHttpRequest`) don't get `on` / `off`. Use `addEventListener` there.

## Capture and listener options

The third argument is passed straight to `addEventListener`, so both forms work:

```js title="app.js"
document.on("click", track, true);                    // capture phase
window.on("scroll", onScroll, { passive: true });     // options object
$(".intro").on("click", hideIntro, { once: true });   // runs one time, then removes itself
```

## Removing a listener

`off` needs **the same function** you gave to `on`, and the same capture setting:

```js title="app.js"
button.on("click", () => save());
button.off("click", () => save());     // ✗ a new function, so nothing is removed

const onClick = () => save();
button.on("click", onClick);
button.off("click", onClick);          // ✓

document.on("click", track, true);
document.off("click", track);          // ✗ added with capture, removed without
document.off("click", track, true);    // ✓
```

## emit: send your own events

`emit(name, data)` sends an event on `window`. Listen for it with `window.on`, and read the data from `e.detail`:

```js title="app.js"
import helpers from "olum-helpers";

const { emit } = helpers;

window.on("cart:updated", (e) => {
  console.log(e.detail.count);   // 3
});

emit("cart:updated", { count: 3 });
```

This is the easy way to let unrelated parts of your app talk to each other. See [Share Data Between Components](/docs/share-data).

## Good to know

- `emit` always sends on `window`. Listening on an element or on `document` never hears it.
- Listeners run **right away**, before `emit` returns. A listener added after the `emit` misses it.
- Pick names that can't clash with the browser's own events: `"cart:updated"` or `"TodosChanged"`, not `"load"` or `"message"`.
- `on` and `off` return nothing, so they can't be chained.
