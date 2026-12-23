import { useEffect, useSyncExternalStore, type RefObject } from 'react'
import { useInView } from 'framer-motion'

/** Which band the fixed header is passing over: the home page's morning blue, or dark, as everywhere else. */
export type HeaderTheme = 'dark' | 'sky'

let theme: HeaderTheme = 'dark'
const listeners = new Set<() => void>()

// the sections under the header right now: two at once for a moment, where one hands over to the next
const under: { band: HeaderTheme }[] = []

function update() {
  const next = under.at(-1)?.band ?? 'dark'
  if (next === theme) return
  theme = next
  listeners.forEach((l) => l())
}

/** A section calls this to colour the header while it is the one under it. */
export function useHeaderBand(ref: RefObject<HTMLElement | null>, band: HeaderTheme) {
  const inside = useInView(ref, { margin: '0px 0px -96% 0px' })
  useEffect(() => {
    if (!inside) return
    const me = { band }
    under.push(me)
    update()
    return () => {
      under.splice(under.indexOf(me), 1)
      update()
    }
  }, [inside, band])
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useHeaderTheme(): HeaderTheme {
  return useSyncExternalStore(
    subscribe,
    () => theme,
    () => 'dark',
  )
}
