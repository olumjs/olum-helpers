---
title: $ Selector
group: DOM
order: 20
---

`$` is a short way to write `document.querySelector` and `document.querySelectorAll`.

```js title="app.js"
import helpers from "olum-helpers";

const { $ } = helpers;

const header = $(".header");   // the first match, or null
const items = $("li", true);   // every match, as an array ([] when none)
```

It takes the same CSS selectors as `querySelector`: `"#id"`, `".class"`, `"nav > a"`, `"[name=email]"` and so on.

## One element or all of them

- `$(selector)` returns the **first** matching element.
- `$(selector, true)` returns **all** of them, as a real array.

Because it's a real array (not a `NodeList`), `map`, `filter` and friends work straight away:

```js title="app.js"
const names = $(".user-name", true).map((el) => el.textContent);
const checked = $("input[type=checkbox]", true).filter((box) => box.checked);
```

## Search inside an element

Pass an element to `$` and it gets a `.get()` method that searches **inside** it. `.get()` takes the same arguments as `$`:

```js title="app.js"
const nav = $("nav");

const firstLink = $(nav).get("a");       // first <a> inside nav
const links = $(nav).get("a", true);     // every <a> inside nav
```

`.get()` only exists on elements you've passed to `$` yourself:

```js title="app.js"
$("nav").get("a");        // ✗ TypeError: .get is not a function
$($("nav")).get("a");     // ✓
$(nav).get("ul").get("li"); // ✗ the <ul> it returns has no .get()
$($(nav).get("ul")).get("li"); // ✓
```

## When nothing matches

| Call | Nothing found |
|------|---------------|
| `$(".save")` | `null` |
| `$(".save", true)` | `[]` |

So check single elements before using them:

```js title="app.js"
$(".save").on("click", save);    // ✗ TypeError when there's no .save on the page
$(".save")?.on("click", save);   // ✓ does nothing when it's missing
```

An empty array is always safe to loop over, so `$(".row", true).forEach(...)` never needs a check.

## Good to know

- `$` reads the page **at the moment you call it**. Elements added later need a new `$` call.
- Leave the second argument out to get one element. Don't pass `false`: `$(".save", false)` gives the element when it's found but `[]` (not `null`) when it isn't.
- Anything that isn't a string is handed back as it is. That's what lets `$(element)` work.
- An invalid selector throws a `SyntaxError`, just like `querySelector`.
