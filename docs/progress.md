---
title: Upload & Download Progress
group: HTTP
order: 90
---

Add `onUploadProgress` or `onDownloadProgress` to any [`origin`](/docs/origin) request to know how much has been sent or received so far.

```js title="app.js"
const res = await origin("/api/upload", {
  method: "POST",
  body: form,
  onUploadProgress: ({ percentage }) => {
    progressBar.value = percentage ?? 0;
  },
});
```

## Upload progress

```html title="index.html"
<input type="file" id="avatar" />
<progress id="bar" max="100" value="0"></progress>
```

```js title="app.js"
const form = new FormData();
form.append("avatar", $("#avatar").files[0]);

const res = await origin("/api/avatar", {
  method: "POST",
  body: form,   // no Content-Type header: the browser adds it
  onUploadProgress: ({ percentage }) => {
    $("#bar").value = percentage ?? 0;
  },
});
```

## Download progress

Useful for big files. The body still works like any other `Response`, binary files included:

```js title="app.js"
const res = await origin("/files/report.pdf", {
  onDownloadProgress: ({ loaded, percentage }) => {
    label.textContent = percentage !== null ? `${percentage}%` : `${loaded} bytes`;
  },
});

const blob = await res.blob();
link.href = URL.createObjectURL(blob);
```

## What the callback gets

| Field | What it is |
|-------|------------|
| `loaded` | bytes sent or received so far |
| `total` | total bytes, when the size is known |
| `lengthComputable` | `true` when `total` is known |
| `percentage` | `0` to `100`, or `null` when the size is unknown |

`percentage` is `null` when the server doesn't send a size, so always handle it: `percentage ?? 0`, or show `loaded` instead.

## Everything together

Upload progress, download progress, a timeout and a cancel button can all be used at once:

```js title="app.js"
const controller = new AbortController();
$("#cancel").on("click", () => controller.abort());

const res = await origin("/api/convert", {
  method: "POST",
  body: file,
  timeout: 60000,
  signal: controller.signal,
  onUploadProgress: (p) => console.log("sent", p.percentage),
  onDownloadProgress: (p) => console.log("received", p.percentage),
});
```

## How it works

`fetch` can't report upload progress, so when you add a progress callback, `origin` sends that request with the older `XMLHttpRequest` instead. You still write `fetch` syntax and get a `fetch` `Response` back.

| You pass | `origin` uses |
|----------|---------------|
| nothing extra, `timeout`, `signal` | `fetch` |
| `onUploadProgress` or `onDownloadProgress` | `XMLHttpRequest` |
| a `file://` URL | `XMLHttpRequest` |

## Options that can't be combined

A few `fetch` options don't exist in `XMLHttpRequest`. When you ask for progress **and** one of these, `origin` rejects with a `TypeError` instead of quietly dropping one of them:

- a `Request` object instead of a URL
- a `ReadableStream` as the `body`
- `credentials: "omit"`
- `redirect` other than `"follow"`
- `mode` other than `"cors"`
- `cache` other than `"default"`
- `referrer`, `referrerPolicy`, `integrity`, `keepalive` or `priority`

```js title="app.js"
await origin("/api/upload", { onUploadProgress, redirect: "manual" });
// ✗ TypeError: origin: redirect: "manual" can't be used with onUploadProgress

await origin("/api/upload", { onUploadProgress, credentials: "include" });
// ✓ "include" works with progress
```

## Good to know

- With progress, the whole answer is downloaded **before** `origin` resolves. `res.body` isn't streamed, and a big file takes its full size in memory.
- `onUploadProgress` on a request to **another domain** makes the browser ask that server for permission first (a CORS "preflight"). The server must allow it.
- For compressed answers (gzip), the size can be off. `percentage` never goes past `100`, but it may reach it a bit early.
- With progress, `res.redirected` is always `false`. `res.url` is still the final address.
- Progress needs `XMLHttpRequest`, which service workers don't have. There, a progress callback rejects.
