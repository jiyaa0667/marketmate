export async function postJson<T>(url: string, payload: unknown, retries = 1): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const rawText = await res.text();
      let parsed: Record<string, unknown> | null = null;

      if (rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
        try {
          parsed = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          parsed = null;
        }
      }

      if (!res.ok) {
        const serverMsg =
          parsed && typeof parsed.error === 'string'
            ? parsed.error
            : `Request could not be completed (status ${res.status}).`;

        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          continue;
        }
        throw new Error(serverMsg);
      }

      if (!parsed) {
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          continue;
        }
        throw new Error('Received an unexpected response from the server. Please try again.');
      }

      return parsed as T;
    } catch (err) {
      lastError =
        err instanceof Error ? err : new Error('Network error while contacting MarketMate AI.');
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        continue;
      }
    }
  }

  throw lastError || new Error('Unable to reach MarketMate AI. Please try again.');
}
