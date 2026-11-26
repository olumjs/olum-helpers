/**
* @name olum-helpers
* @version 0.2.0
* @copyright 2026
* @author Eissa Saber
* @license MIT
*/


const abortError = (signal) =>
  signal?.reason ?? new DOMException("Request aborted", "AbortError");

const timeoutError = () =>
  new DOMException("Request timed out", "TimeoutError");

const toProgress = (event) => ({
  loaded: event.loaded,
  total: event.total,
  lengthComputable: event.lengthComputable,
  percentage:
    event.lengthComputable && event.total > 0
      ? Math.min(100, Math.round((event.loaded / event.total) * 100))
      : null,
});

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

  const isFileProtocol = (() => {
    try {
      const href = url instanceof Request ? url.url : url;

      return new URL(href, globalThis.location?.href).protocol === "file:";
    } catch {
      return false;
    }
  })();

  const xhrReason = isFileProtocol
    ? "file:// URLs"
    : typeof onUploadProgress === "function"
      ? "onUploadProgress"
      : typeof onDownloadProgress === "function"
        ? "onDownloadProgress"
        : null;

  const useXHR = xhrReason !== null;

  if (useXHR) {
    const fetchOnly = fetchOnlyInput(url, fetchOptions);

    if (fetchOnly) {
      return Promise.reject(
        new TypeError(`origin: ${fetchOnly} can't be used with ${xhrReason}`),
      );
    }
  }

  if (!useXHR) {
    if (!(timeout > 0)) {
      return fetch(url, { ...fetchOptions, signal });
    }

    if (signal?.aborted) {
      return Promise.reject(abortError(signal));
    }

    const controller = new AbortController();

    signal?.addEventListener(
      "abort",
      () => controller.abort(abortError(signal)),
      { once: true },
    );

    setTimeout(() => controller.abort(timeoutError()), timeout);

    return fetch(url, { ...fetchOptions, signal: controller.signal });
  }

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError(signal));
      return;
    }

    const xhr = new XMLHttpRequest();

    const method = fetchOptions.method || "GET";

    xhr.open(method, url, true);

    xhr.timeout = timeout;

    xhr.responseType = "arraybuffer";

    xhr.withCredentials = fetchOptions.credentials === "include";

    if (fetchOptions.headers) {
      new Headers(fetchOptions.headers).forEach((value, key) => {
        xhr.setRequestHeader(key, value);
      });
    }

    if (onUploadProgress) {
      xhr.upload.onprogress = (event) => onUploadProgress(toProgress(event));
    }

    if (onDownloadProgress) {
      xhr.onprogress = (event) => onDownloadProgress(toProgress(event));
    }

    const onAbort = () => xhr.abort();

    signal?.addEventListener("abort", onAbort, { once: true });

    const settle = (fn, value) => {
      signal?.removeEventListener("abort", onAbort);
      fn(value);
    };

    xhr.onload = () => {
      try {
        if (xhr.status === 0 && !isFileProtocol) {
          settle(reject, new TypeError("Network request failed"));
          return;
        }

        const status = xhr.status === 0 ? 200 : xhr.status;
        const statusText = xhr.status === 0 ? "OK" : xhr.statusText;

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

        const noBody =
          status === 204 ||
          status === 205 ||
          status === 304 ||
          method.toUpperCase() === "HEAD";

        const response = new Response(noBody ? null : xhr.response, {
          status,
          statusText,
          headers,
        });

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
