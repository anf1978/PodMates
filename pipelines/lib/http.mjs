/** @param {number} ms */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry only explicitly transient responses, preserving each provider's traffic policy.
 * @param {string} url
 * A request that hangs or drops counts as transient, so one stuck connection can't hold a job for hours (168).
 * @param {{ userAgent: string, tries?: number, timeout?: number, retryDelay?: (attempt: number, response?: Response) => number }} options
 */
export async function getJson(
  url,
  { userAgent, tries = 4, timeout = 30_000, retryDelay = (attempt) => 1500 * attempt },
) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    let response;
    let problem;
    try {
      response = await fetch(url, {
        headers: { "User-Agent": userAgent, Accept: "application/json" },
        signal: AbortSignal.timeout(timeout),
      });
      // Awaited here so a body that stalls half way is retried too.
      if (response.ok) return await response.json();
      problem = `HTTP ${response.status}`;
    } catch (error) {
      if (error instanceof SyntaxError) throw error;
      problem = error instanceof Error ? error.message : String(error);
    }
    if (response && !response.ok) {
      if (response.status === 404) return null;
      if (response.status !== 429 && response.status < 500) {
        throw new Error(`HTTP ${response.status} for ${url}`);
      }
    }
    if (attempt < tries) {
      const delay = retryDelay(attempt, response);
      console.warn(`${problem} for ${url}; retrying in ${delay}ms`);
      await sleep(delay);
    }
  }
  throw new Error(`Gave up after ${tries} attempts: ${url}`);
}
