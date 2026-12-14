const REQUEST_TIMEOUT_MS = 5000;

// Turns a failed fetch into a short message a person can act on.
const describeConnectionError = (err) => {
  if (err.name === 'TimeoutError') {
    return `No response within ${REQUEST_TIMEOUT_MS / 1000} seconds`;
  }

  // Node puts the real network reason (ECONNREFUSED, ENOTFOUND, ...) in err.cause.
  if (err.cause && err.cause.code) {
    return `Could not connect (${err.cause.code})`;
  }

  return `Could not connect (${err.message})`;
};

// Calls the URL once. Any 2xx answer means "up"; anything else means "down".
const pingUrl = async (url) => {
  const startedAt = Date.now();

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    const responseTimeMs = Date.now() - startedAt;

    // We only need the status code, so discard the body to free the connection.
    if (response.body) {
      await response.body.cancel();
    }

    if (response.ok) {
      return { isUp: true, responseTimeMs, error: null };
    }
    return { isUp: false, responseTimeMs, error: `Responded with HTTP ${response.status}` };
  } catch (err) {
    return { isUp: false, responseTimeMs: null, error: describeConnectionError(err) };
  }
};

// Checks one service and saves the result on it. Returns the updated service.
export const checkServiceHealth = async (service) => {
  const result = await pingUrl(service.url);

  if (result.isUp) {
    service.status = 'up';
  } else {
    service.status = 'down';
  }
  service.lastCheckedAt = new Date();
  service.lastResponseTimeMs = result.responseTimeMs;
  service.lastError = result.error;

  return service.save();
};
