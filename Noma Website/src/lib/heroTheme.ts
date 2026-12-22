import { useSyncExternalStore } from 'react'

/**
 * Which band the fixed header is sitting on. The homepage hero turns light
 * when the Aluminum board is chosen, and the header (outside the page, in
 * App.tsx) has to follow it until the hero scrolls away. Dark everywhere else.
 */
export type HeroTheme = 'dark' | 'light'

let theme: HeroTheme = 'dark'
const listeners = new Set<() => void>()

export function setHeaderTheme(next: HeroTheme) {
  if (next === theme) return
  theme = next
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useHeaderTheme(): HeroTheme {
  return useSyncExternalStore(
    subscribe,
    () => theme,
    () => 'dark',
  )
}
