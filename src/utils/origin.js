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
      return new URL(url, globalThis.location?.href).protocol === "file:";
    } catch {
      return false;
    }
  })();

  // Automatically select transport (fetch doesn't support file:// in browsers)
  const useXHR =
    isFileProtocol ||
    typeof onUploadProgress === "function" ||
    typeof onDownloadProgress === "function";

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
