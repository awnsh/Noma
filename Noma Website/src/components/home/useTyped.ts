import { useEffect, useState } from 'react'

/** Someone typing at an easy pace: a little uneven, slower after a word or a full stop. */
function pace(text: string, n: number) {
  const last = text[n - 1] ?? ''
  if (last === '.' || last === '?') return 420
  if (last === ',') return 260
  return 62 + ((n * 37) % 5) * 16 + (last === ' ' ? 50 : 0)
}

/** How many letters of `text` are down so far. Runs while `on`, and picks up where it stopped. */
export function useTyped(text: string, on: boolean) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!on || n >= text.length) return
    const t = window.setTimeout(() => setN(n + 1), n === 0 ? 700 : pace(text, n))
    return () => window.clearTimeout(t)
  }, [text, on, n])
  return [n, setN] as const
}
