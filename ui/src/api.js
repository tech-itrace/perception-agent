const BASE = ''  // proxied by Vite to localhost:8000

export async function fetchSummary() {
  const res = await fetch(`${BASE}/demo/summary`)
  if (!res.ok) throw new Error('Failed to fetch summary')
  return res.json()
}

export async function fetchInfluencer(slug) {
  const res = await fetch(`${BASE}/demo/influencer/${slug}`)
  if (!res.ok) throw new Error(`Failed to fetch influencer: ${slug}`)
  return res.json()
}

export function openStatusStream(onEvent) {
  const es = new EventSource(`${BASE}/demo/status/stream`)
  es.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data)
      onEvent(data)
      if (data.complete) es.close()
    } catch (_) {}
  }
  es.onerror = () => es.close()
  return () => es.close()
}
