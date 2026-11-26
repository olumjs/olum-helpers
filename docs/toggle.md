---
title: Toggle Height
group: DOM
order: 40
---

`element.toggle()` slides an element open or closed by animating its height.

```js title="app.js"
const panel = $(".panel");

$(".panel-button").on("click", () => panel.toggle());       // 0.3 seconds
$(".slow-button").on("click", () => panel.toggle(0.8));     // 0.8 seconds
```

The number is the length of the animation in **seconds**. Leave it out for `0.3`.

## Start closed

An element starts open. To start closed, give it no height and hide what overflows:

```html title="index.html"
<button class="faq-button">Show answer</button>
<div class="faq-answer" style="height: 0; overflow: hidden">
  <p>Yes, it works without a framework.</p>
</div>
```

```js title="app.js"
$(".faq-button").on("click", () => $(".faq-answer").toggle());
```

## Keep padding on an inner element

`toggle()` decides "open or closed" from the element's height, and that height includes its padding. A closed element with vertical padding still looks open to it, so it **never opens again**. Put the padding on a wrapper inside:

```html title="index.html"
<!-- ✗ the padding keeps it "open", so the second toggle does nothing -->
<div class="panel" style="padding: 16px">…</div>

<!-- ✓ the toggled element has no padding, the inner one does -->
<div class="panel">
  <div style="padding: 16px">…</div>
</div>
```

## Good to know

- The animation starts about **100 ms** after the call.
- Once open, the height is fixed in pixels. If the content grows later (new items, an image loads), the extra is cut off. Set `panel.style.height = "auto"` after changing the content.
- It writes `height`, `overflow` and `transition` as inline styles on the element, replacing any you set there yourself.
- It works on any element, including ones you get from `$` or `querySelector`.
