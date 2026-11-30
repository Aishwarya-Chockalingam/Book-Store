// Small fetch wrapper for the bookstore API (same-origin; the session lives in an HttpOnly cookie).
export async function api(method, path, body) {
  const hasBody = method !== 'GET'
  try {
    const res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
      body: hasBody ? JSON.stringify(body ?? {}) : undefined,
    })
    let data = null
    try {
      data = await res.json()
    } catch {
      // empty or non-JSON body
    }
    return { ok: res.ok, status: res.status, data }
  } catch {
    return { ok: false, status: 0, data: null }
  }
}
