/**
 * Tiny in-memory TTL cache with in-flight de-duplication (many concurrent misses -> one DB call).
 * Values are cloned on the way in and out so callers can never mutate the cached copy.
 * ttlMs <= 0 disables caching (loaders always run).
 */
export function createCache({ ttlMs, maxEntries = 200 }) {
  const entries = new Map(); // key -> { value, expiresAt }
  const inflight = new Map(); // key -> Promise

  async function wrap(key, loader) {
    if (ttlMs <= 0) return loader();

    const hit = entries.get(key);
    if (hit && hit.expiresAt > Date.now()) return structuredClone(hit.value);

    if (!inflight.has(key)) {
      const generation = version;
      const promise = loader()
        .then((value) => {
          // A write happened while we were loading: don't cache a possibly stale result.
          if (generation === version) {
            if (entries.size >= maxEntries) entries.delete(entries.keys().next().value);
            entries.set(key, { value: structuredClone(value), expiresAt: Date.now() + ttlMs });
          }
          return value;
        })
        .finally(() => inflight.delete(key));
      inflight.set(key, promise);
    }
    return structuredClone(await inflight.get(key));
  }

  let version = 0;
  function clear() {
    version += 1;
    entries.clear();
    inflight.clear();
  }

  return { wrap, clear };
}
