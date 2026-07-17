const DEFAULT_TTL = 5 * 60 * 1000

export function readCache(key, ttl = DEFAULT_TTL) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    if (Date.now() - parsed.ts > ttl) return null
    return parsed.value
  } catch {
    return null
  }
}

export function writeCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), value }))
  } catch {
    // Ignore quota or storage errors.
  }
}

export async function cachedRequest(fetcher, key, ttl = DEFAULT_TTL) {
  const cached = readCache(key, ttl)
  if (cached != null) return cached
  const value = await fetcher()
  writeCache(key, value)
  return value
}
