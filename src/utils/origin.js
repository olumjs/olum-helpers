function origin(url, options = {}) {
  const {
    onUploadProgress,
    onDownloadProgress,
    timeout = 0,
    signal,
    ...fetchOptions
  } = options;

  // Automatically select transport
  const useXHR =
    typeof onUploadProgress === "function" ||
    typeof onDownloadProgress === "function";

  // ==========================================
  // FETCH (default)
  // ==========================================
  if (!useXHR) {
    let fetchSignal = signal;

    if (timeout > 0) {
      const timeoutSignal = AbortSignal.timeout(timeout);

      fetchSignal = signal
        ? AbortSignal.any([signal, timeoutSignal])
        : timeoutSignal;
    }

    return fetch(url, {
      ...fetchOptions,
      signal: fetchSignal,
    });
  }

  // ==========================================
  // XMLHttpRequest (progress support)
  // ==========================================
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    const method = fetchOptions.method || "GET";

    xhr.open(method, url, true);

    xhr.timeout = timeout;

    // Credentials
    xhr.withCredentials = fetchOptions.credentials === "include";

    // Headers
    if (fetchOptions.headers) {
      const headers = new Headers(fetchOptions.headers);

      headers.forEach((value, key) => {
        xhr.setRequestHeader(key, value);
      });
    }

    // Body
    const body = fetchOptions.body ?? null;

    // Upload progress
    if (onUploadProgress) {
      xhr.upload.onprogress = (event) => {
        onUploadProgress({
          loaded: event.loaded,
          total: event.total,
          lengthComputable: event.lengthComputable,
          percentage: event.lengthComputable
            ? Math.round((event.loaded / event.total) * 100)
            : null,
        });
      };
    }

    // Download progress
    if (onDownloadProgress) {
      xhr.onprogress = (event) => {
        onDownloadProgress({
          loaded: event.loaded,
          total: event.total,
          lengthComputable: event.lengthComputable,
          percentage: event.lengthComputable
            ? Math.round((event.loaded / event.total) * 100)
            : null,
        });
      };
    }

    // Abort support
    const abort = () => xhr.abort();

    if (signal) {
      if (signal.aborted) {
        reject(new DOMException("Request aborted", "AbortError"));
        return;
      }

      signal.addEventListener("abort", abort, {
        once: true,
      });
    }

    // Cleanup
    const cleanup = () => {
      signal?.removeEventListener("abort", abort);
    };

    // Response
    xhr.onload = () => {
      cleanup();

      // Status 0 indicates network/CORS failure
      if (xhr.status === 0) {
        reject(new TypeError("Network request failed"));
        return;
      }

      // Parse response headers
      const headers = new Headers();

      xhr
        .getAllResponseHeaders()
        .trim()
        .split(/[\r\n]+/)
        .forEach((line) => {
          if (!line) return;

          const separator = line.indexOf(":");

          if (separator === -1) return;

          const name = line.slice(0, separator).trim();
          const value = line.slice(separator + 1).trim();

          headers.append(name, value);
        });

      // Bodyless responses
      const noBody =
        xhr.status === 204 ||
        xhr.status === 205 ||
        xhr.status === 304 ||
        method.toUpperCase() === "HEAD";

      // Normalize XHR response into Fetch Response
      const response = new Response(noBody ? null : xhr.responseText, {
        status: xhr.status,
        statusText: xhr.statusText,
        headers,
      });

      resolve(response);
    };

    // Network error
    xhr.onerror = () => {
      cleanup();
      reject(new TypeError("Network request failed"));
    };

    // Timeout
    xhr.ontimeout = () => {
      cleanup();

      reject(new DOMException("Request timed out", "TimeoutError"));
    };

    // Abort
    xhr.onabort = () => {
      cleanup();

      reject(new DOMException("Request aborted", "AbortError"));
    };

    xhr.send(body);
  });
}
export { origin };
