---
title: HTTP Requests
group: HTTP
order: 80
---

`origin` works like `fetch` and takes the same options, plus `timeout`, `onUploadProgress` and `onDownloadProgress`.

```js title="app.js"
import helpers from "olum-helpers";

const { origin } = helpers;

const res = await origin("/api/users");
const users = await res.json();
```

It always gives you back a normal `Response`, so `res.ok`, `res.status`, `res.json()`, `res.text()` and `res.blob()` work like with `fetch`.

## Sending data

```js title="app.js"
const res = await origin("/api/users", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({ name: "Mary" }),
});
```

For forms and files, pass a `FormData` as the `body` and **don't** set `Content-Type`. The browser adds it, with the boundary it needs:

```js title="app.js"
const form = new FormData(document.querySelector("form"));
await origin("/api/profile", { method: "POST", body: form });
```

To send cookies to another domain, add `credentials: "include"`, same as `fetch`.

## Check res.ok

Like `fetch`, a `404` or `500` **doesn't** reject. Only a request that never got an answer does. Check `res.ok` yourself:

```js title="app.js"
// ✗ a 404 error page is read as if it were a user
const user = await (await origin("/api/users/99")).json();

// ✓
const res = await origin("/api/users/99");
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const user = await res.json();
```

## Timeout

`timeout` is in **milliseconds**. When it runs out, the request stops and rejects with a `TimeoutError`:

```js title="app.js"
const res = await origin("/api/report", { timeout: 5000 });
```

It covers the whole request, **reading the body included**, so `res.json()` can still fail with `TimeoutError` if you read it after the time is up. Leave it out (or use `0`) for no limit.

## Cancel a request

Pass an `AbortController`'s `signal`, then call `abort()`:

```js title="app.js"
const controller = new AbortController();

origin("/api/search?q=olum", { signal: controller.signal })
  .then((res) => res.json())
  .then(showResults)
  .catch((error) => {
    if (error.name !== "AbortError") throw error;   // cancelled on purpose: ignore it
  });

controller.abort();
```

`controller.abort(reason)` rejects with your own `reason` instead: `controller.abort(new Error("user left"))`.

`timeout` and `signal` work together. Whichever comes first stops the request:

```js title="app.js"
await origin("/api/data", { timeout: 8000, signal: controller.signal });
```

## Handle every kind of failure

| Error | When |
|-------|------|
| `TimeoutError` | `timeout` ran out |
| `AbortError` | the signal was aborted (or your own `reason`) |
| `TypeError` | the network failed, CORS blocked it, or the options [can't be combined](/docs/progress#options-that-cant-be-combined) |
| (none, check `res.ok`) | the server answered with an error status |

```js title="app.js"
try {
  const res = await origin("/api/data", { timeout: 5000, signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
} catch (error) {
  if (error.name === "TimeoutError") showMessage("The server is slow, try again.");
  else if (error.name === "AbortError") return;
  else if (error instanceof TypeError) showMessage("You seem to be offline.");
  else showMessage(error.message);
}
```

## Local files

Pages opened from disk (Cordova, Electron, a local `index.html`) can read files next to them. `origin` handles `file://` for you, since `fetch` can't:

```js title="app.js"
const res = await origin("./data/config.json");   // relative to a page opened from disk
const config = await res.json();
```

A missing file rejects in Chrome and Electron. Some other browsers instead answer with an empty `200`, so check that the content is what you expect.

## Final URL after redirects

`res.url` is the address the answer came from, after any redirects:

```js title="app.js"
const res = await origin("/short/abc");
console.log(res.url);   // "https://example.com/full/article"
```

## Good to know

- Everything `fetch` accepts works: `Request` objects, `redirect`, `cache`, `mode`, `keepalive`, `referrerPolicy` and the rest. The only exceptions are when you also ask for [progress](/docs/progress).
- `HEAD` requests and `204`, `205` and `304` answers have no body (`res.body` is `null`).
- For upload and download progress, see [Upload & Download Progress](/docs/progress).
