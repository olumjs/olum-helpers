/*
  origin(): known issues & limitations
  =====================================

  Transport selection
  - onDownloadProgress forces XHR, even though fetch could report download
    progress by streaming response.body. Because of this, download progress
    can't be combined with fetch-only inputs (Request object, ReadableStream
    body, credentials: "omit", redirect: "manual", cache, mode, etc.).
    Those combinations reject with a TypeError.
  - file:// URLs reject on any non-default fetch option (e.g. cache: "no-store")
    even though those options don't mean anything for local files.

  file:// handling
  - A missing local file can't always be detected: Chrome/Electron fire onerror
    (rejects correctly), but engines that fire onload with status 0 and an empty
    body resolve as 200 with an empty body.

  fetch path (timeout)
  - The timeout timer is never cleared, so it also covers reading the body:
    reading the body after `timeout` ms (e.g. a slow consumer) fails with
    TimeoutError even if the download already finished.
  - The "abort" listener added to the caller's signal is only removed when that
    signal aborts. Reusing one long-lived signal for many requests with a
    timeout piles up listeners.
  - Older browsers ignore controller.abort(reason), so they reject with a
    generic AbortError instead of the TimeoutError / custom reason.

  XHR path
  - The whole response is buffered in memory before resolving, so there's no
    real streaming: res.body only becomes readable after the download ends,
    and large downloads use memory for their full size.
  - The built Response isn't identical to a fetch one: res.redirected is always
    false and res.type is "default" (fetch gives "basic"/"cors"). res.url is
    patched from xhr.responseURL.
  - Download percentage can be inaccurate for compressed (gzip/br) responses,
    because event.total may be the compressed size. It's clamped to 100, so it
    can stay at 100 before the download ends.
  - onUploadProgress on a cross-origin request always triggers a CORS
    preflight (OPTIONS), even for "simple" requests.
  - Not available where XMLHttpRequest doesn't exist (service workers, Node,
    Deno): progress callbacks / file:// reject with a ReferenceError there.

  Environment
  - Needs the fetch API globals (fetch, Request, Response, Headers,
    AbortController, DOMException) even for the XHR path. Without Request,
    file:// detection silently returns false.
*/

/*
  origin(): usage examples
  ========================

  Same syntax as fetch(url, options), plus 3 extra options:
    timeout             ms before rejecting with TimeoutError (0 = none)
    onUploadProgress    ({ loaded, total, lengthComputable, percentage }) => {}
    onDownloadProgress  ({ loaded, total, lengthComputable, percentage }) => {}
  It always resolves with a standard Response (res.ok, res.json(), res.blob()...).

  1) Basic GET (uses fetch)
     const res = await origin("/api/users");
     const users = await res.json();

  2) POST JSON with headers
     const res = await origin("/api/users", {
       method: "POST",
       headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
       body: JSON.stringify({ name: "Ali" }),
     });

  3) HTTP errors don't reject (same as fetch): check res.ok
     const res = await origin("/api/missing");
     if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);

  4) Timeout
     const res = await origin("/api/slow", { timeout: 5000 });

  5) Cancel with AbortController (works on both transports)
     const controller = new AbortController();
     const promise = origin("/api/search?q=abc", { signal: controller.signal });
     controller.abort();                         // rejects with AbortError
     controller.abort(new Error("user left"));   // or rejects with your own reason

  6) Timeout + signal together (whichever happens first)
     const res = await origin("/api/data", { timeout: 8000, signal: controller.signal });

  7) Cookies on cross-origin requests
     const res = await origin("https://api.example.com/me", { credentials: "include" });

  8) Upload progress (uses XHR)
     const form = new FormData();
     form.append("avatar", fileInput.files[0]);
     const res = await origin("/api/upload", {
       method: "POST",
       body: form, // don't set Content-Type: the browser adds the multipart boundary
       onUploadProgress: ({ percentage }) => {
         progressBar.value = percentage ?? 0; // null when the size is unknown
       },
     });

  9) Download progress, binary file (uses XHR)
     const res = await origin("/files/report.pdf", {
       onDownloadProgress: ({ loaded, total, percentage }) => {
         label.textContent = percentage !== null ? `${percentage}%` : `${loaded} bytes`;
       },
     });
     const blob = await res.blob();
     link.href = URL.createObjectURL(blob);

  10) Upload + download progress, timeout and cancel together
      const controller = new AbortController();
      const res = await origin("/api/convert", {
        method: "POST",
        body: file,
        timeout: 60000,
        signal: controller.signal,
        onUploadProgress: (p) => console.log("up", p.percentage),
        onDownloadProgress: (p) => console.log("down", p.percentage),
      });

  11) Local files: file:// or relative URLs in a page opened from disk
      (Cordova, Electron, local HTML). Uses XHR automatically; status 0 becomes 200.
      const res = await origin("./data/config.json");
      const config = await res.json();

  12) Fetch-only features (uses fetch, since no progress callbacks are passed)
      await origin("/api/login", { redirect: "manual", cache: "no-store" });
      await origin(new Request("/api/users", { method: "GET" }));
      await origin("/api/log", { method: "POST", body: data, keepalive: true });

  13) Final URL after redirects (both transports)
      const res = await origin("/short/abc");
      console.log(res.url); // e.g. "https://example.com/full/article"

  14) Bodyless responses: HEAD / 204 / 205 / 304 give a null body
      const res = await origin("/files/big.zip", { method: "HEAD" });
      const size = Number(res.headers.get("content-length"));

  15) Handling every kind of failure
      try {
        const res = await origin("/api/data", { timeout: 5000, signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (error) {
        if (error.name === "TimeoutError") {
          // took longer than timeout
        } else if (error.name === "AbortError") {
          // signal aborted
        } else if (error instanceof TypeError) {
          // network/CORS failure, or an XHR-only feature combined with
          // a fetch-only option (see example 16)
        } else {
          // HTTP error thrown above, or your custom abort reason
        }
      }

  16) Unsupported combination: rejects instead of silently dropping a feature
      await origin("/api/upload", { onUploadProgress, redirect: "manual" });
      // TypeError: origin: redirect: "manual" can't be used with onUploadProgress
*/

const abortError = (signal) =>
  signal?.reason ?? new DOMException("Request aborted", "AbortError");

const timeoutError = () =>
  new DOMException("Request timed out", "TimeoutError");

const toProgress = (event) => ({
  loaded: event.loaded,
  total: event.total,
  lengthComputable: event.lengthComputable,
  // Clamped: with compressed responses some browsers report loaded > total
  percentage:
    event.lengthComputable && event.total > 0
      ? Math.min(100, Math.round((event.loaded / event.total) * 100))
      : null,
});

// fetch options XHR can honor, and the values it can honor them with
const XHR_COMPATIBLE = {
  credentials: ["same-origin", "include"],
  redirect: ["follow"],
  mode: ["cors"],
  cache: ["default"],
  referrer: ["about:client"],
  referrerPolicy: [""],
  integrity: [""],
  keepalive: [false],
  priority: ["auto"],
};

// Returns a description of the first input only fetch supports, or null
const fetchOnlyInput = (url, fetchOptions) => {
  if (url instanceof Request) return "a Request object";

  if (
    typeof ReadableStream !== "undefined" &&
    fetchOptions.body instanceof ReadableStream
  ) {
    return "a ReadableStream body";
  }

  const key = Object.keys(XHR_COMPATIBLE).find(
    (key) =>
      fetchOptions[key] !== undefined &&
      !XHR_COMPATIBLE[key].includes(fetchOptions[key]),
  );

  return key ? `${key}: ${JSON.stringify(fetchOptions[key])}` : null;
};

function origin(url, options = {}) {
  const {
    onUploadProgress,
    onDownloadProgress,
    timeout = 0,
    signal,
    ...fetchOptions
  } = options;

  // file:// requests (Cordova, Electron, local HTML) report status 0 on success
  const isFileProtocol = (() => {
    try {
      const href = url instanceof Request ? url.url : url;

      return new URL(href, globalThis.location?.href).protocol === "file:";
    } catch {
      return false;
    }
  })();

  // Automatically select transport: XHR only when a feature needs it
  // (progress events, or file:// which fetch doesn't support in browsers)
  const xhrReason = isFileProtocol
    ? "file:// URLs"
    : typeof onUploadProgress === "function"
      ? "onUploadProgress"
      : typeof onDownloadProgress === "function"
        ? "onDownloadProgress"
        : null;

  const useXHR = xhrReason !== null;

  // Fail loudly instead of silently dropping a feature the caller asked for
  if (useXHR) {
    const fetchOnly = fetchOnlyInput(url, fetchOptions);

    if (fetchOnly) {
      return Promise.reject(
        new TypeError(`origin: ${fetchOnly} can't be used with ${xhrReason}`),
      );
    }
  }

  // ==========================================
  // FETCH (default)
  // ==========================================
  if (!useXHR) {
    if (!(timeout > 0)) {
      return fetch(url, { ...fetchOptions, signal });
    }

    if (signal?.aborted) {
      return Promise.reject(abortError(signal));
    }

    // AbortController + setTimeout instead of AbortSignal.any/timeout,
    // which are missing in older browsers
    const controller = new AbortController();

    signal?.addEventListener(
      "abort",
      () => controller.abort(abortError(signal)),
      { once: true },
    );

    // Not cleared on success: like XHR's timeout, it also covers reading the body
    setTimeout(() => controller.abort(timeoutError()), timeout);

    return fetch(url, { ...fetchOptions, signal: controller.signal });
  }

  // ==========================================
  // XMLHttpRequest (progress & file:// support)
  // ==========================================
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError(signal));
      return;
    }

    const xhr = new XMLHttpRequest();

    const method = fetchOptions.method || "GET";

    xhr.open(method, url, true);

    xhr.timeout = timeout;

    // Raw bytes, so blob()/arrayBuffer() work for binary files
    xhr.responseType = "arraybuffer";

    // Credentials
    xhr.withCredentials = fetchOptions.credentials === "include";

    // Headers
    if (fetchOptions.headers) {
      new Headers(fetchOptions.headers).forEach((value, key) => {
        xhr.setRequestHeader(key, value);
      });
    }

    // Progress
    if (onUploadProgress) {
      xhr.upload.onprogress = (event) => onUploadProgress(toProgress(event));
    }

    if (onDownloadProgress) {
      xhr.onprogress = (event) => onDownloadProgress(toProgress(event));
    }

    // Abort support
    const onAbort = () => xhr.abort();

    signal?.addEventListener("abort", onAbort, { once: true });

    const settle = (fn, value) => {
      signal?.removeEventListener("abort", onAbort);
      fn(value);
    };

    // Response
    xhr.onload = () => {
      try {
        // Status 0 indicates network/CORS failure, except for file://
        // where a successful load also reports status 0
        if (xhr.status === 0 && !isFileProtocol) {
          settle(reject, new TypeError("Network request failed"));
          return;
        }

        // Response() only accepts 200-599, so normalize file:// success to 200
        const status = xhr.status === 0 ? 200 : xhr.status;
        const statusText = xhr.status === 0 ? "OK" : xhr.statusText;

        // Parse response headers
        const headers = new Headers();

        xhr
          .getAllResponseHeaders()
          .trim()
          .split(/[\r\n]+/)
          .forEach((line) => {
            const separator = line.indexOf(":");

            if (separator === -1) return;

            headers.append(
              line.slice(0, separator).trim(),
              line.slice(separator + 1).trim(),
            );
          });

        // Bodyless responses
        const noBody =
          status === 204 ||
          status === 205 ||
          status === 304 ||
          method.toUpperCase() === "HEAD";

        // Normalize XHR response into Fetch Response
        const response = new Response(noBody ? null : xhr.response, {
          status,
          statusText,
          headers,
        });

        // Constructed Responses have an empty url; expose the final (post-redirect) one
        Object.defineProperty(response, "url", { value: xhr.responseURL });

        settle(resolve, response);
      } catch (error) {
        settle(reject, error);
      }
    };

    xhr.onerror = () => settle(reject, new TypeError("Network request failed"));

    xhr.ontimeout = () => settle(reject, timeoutError());

    xhr.onabort = () => settle(reject, abortError(signal));

    xhr.send(fetchOptions.body ?? null);
  });
}

export { origin };
