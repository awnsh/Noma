import { useEffect, useSyncExternalStore, type RefObject } from 'react'
import { useInView } from 'framer-motion'

/** Which band the fixed header is passing over: the home page's morning blue, or dark, as everywhere else. */
export type HeaderTheme = 'dark' | 'sky'

let theme: HeaderTheme = 'dark'
const listeners = new Set<() => void>()

function setHeaderTheme(next: HeaderTheme) {
  if (next === theme) return
  theme = next
  listeners.forEach((l) => l())
}

/** A section calls this to colour the header while it is the one under it. */
export function useHeaderBand(ref: RefObject<HTMLElement | null>, band: HeaderTheme) {
  const under = useInView(ref, { margin: '0px 0px -96% 0px' })
  useEffect(() => {
    if (!under) return
    setHeaderTheme(band)
    return () => setHeaderTheme('dark')
  }, [under, band])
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
