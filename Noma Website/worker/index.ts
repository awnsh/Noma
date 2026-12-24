/**
 * The site's only server code: POST /api/event adds one row for a typing test
 * started, finished or shared (src/lib/events.ts sends them, `npm run stats`
 * reads them). Totals only: no text, no IP address, no identifier. The address
 * is public, so anything a real test could not produce is dropped.
 *
 * Everything else on the site is static files, served without running this.
 */

// The bindings this uses, typed by hand rather than pulling in
// @cloudflare/workers-types for them.
interface Statement {
  bind(...values: (string | number | null)[]): Statement
  run(): Promise<unknown>
}
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  DB: { prepare(sql: string): Statement }
}

const TYPES = ['clipper', 'drifter', 'light-touch', 'racer', 'clean-one', 'not-enough']
const KEYBOARDS = ['laptop', 'thin', 'tall', 'other']
/** The most a minute of typing could honestly produce. */
const LIMITS = { extra: 2000, wrong: 2000, missed: 2000, swapped: 2000, letters: 2000, wpm: 400 }
const MAX_BODY = 1024

const empty = (status: number, headers?: HeadersInit) => new Response(null, { status, headers })

async function handleEvent(request: Request, env: Env): Promise<Response> {
  const text = await request.text()
  if (text.length > MAX_BODY) return empty(413)
  let body: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(text)
    if (typeof parsed !== 'object' || parsed === null) return empty(400)
    body = parsed as Record<string, unknown>
  } catch {
    return empty(400)
  }

  const { event } = body
  // The waitlist form announces signups too. Formspree has those already.
  if (event === 'signup') return empty(204)
  if (event !== 'test_started' && event !== 'test_finished' && event !== 'result_shared') return empty(400)

  let row: (string | number | null)[] = Array(8).fill(null)
  if (event === 'test_finished') {
    const { typist_type: type, keyboard } = body
    if (typeof type !== 'string' || !TYPES.includes(type)) return empty(400)
    if (typeof keyboard !== 'string' || !KEYBOARDS.includes(keyboard)) return empty(400)
    const numbers: number[] = []
    for (const [name, max] of Object.entries(LIMITS)) {
      const n = body[name]
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > max) return empty(400)
      numbers.push(n)
    }
    row = [type, keyboard, ...numbers]
  }

  try {
    await env.DB.prepare(
      `INSERT INTO typing_events (day, event, typist_type, keyboard, extra, wrong, missed, swapped, letters, wpm)
       VALUES (date('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(event, ...row)
      .run()
  } catch (error) {
    // Counting must never break the page; the log keeps the miss visible.
    console.error('event write failed', error)
  }
  return empty(204)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/event') return request.method === 'POST' ? handleEvent(request, env) : empty(405, { Allow: 'POST' })
    if (pathname.startsWith('/api/')) return empty(404)
    return env.ASSETS.fetch(request)
  },
}
