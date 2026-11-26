---
title: debug
group: Utilities
order: 60
---

`debug` writes to the console only while you're developing on `localhost`, so your logs can stay in the code when you ship.

```js title="app.js"
import helpers from "olum-helpers";

const { debug } = helpers;

debug("page loaded");            // console.log
debug("slow response", "warn");  // console.warn
debug(error, "error");           // console.error
debug(error, "err");             // "err" works too
```

On your live site the same lines print nothing.

## Levels

The second argument is the name of any `console` method. Leave it out for `"log"`:

```js title="app.js"
debug(users, "table");   // console.table
debug("here", "trace");  // console.trace
debug("info", "info");   // console.info
```

A name `console` doesn't have throws: `debug(x, "warning")` is a `TypeError`.

## Several values at once

Pass an **array** and each item becomes its own argument, like `console.log(a, b, c)`:

```js title="app.js"
debug(["user", user, 42]);   // same as console.log("user", user, 42)
```

So to log an array **itself**, wrap it in another one:

```js title="app.js"
debug([1, 2, 3]);     // ✗ prints 1 2 3
debug([[1, 2, 3]]);   // ✓ prints [1, 2, 3]
```

## Use it as a callback

`debug` takes the value first, so you can pass it straight to `.then`:

```js title="app.js"
origin("/api/users")
  .then((res) => res.json())
  .then(debug)
  .catch((error) => debug(error, "error"));
```

## Good to know

- It logs only when the page's host is exactly **`localhost`** or **`127.0.0.1`**. It stays quiet on `file://`, on your network address (`192.168.x.x`), on `0.0.0.0` and on custom dev domains like `myapp.test`.
- The arguments are still worked out on your live site, it's only the printing that's skipped. Keep heavy work out of them: `debug(expensiveReport())` still runs `expensiveReport()`.
