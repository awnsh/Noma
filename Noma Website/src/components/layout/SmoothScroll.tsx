import { useEffect, useState } from 'react'
import { ReactLenis } from 'lenis/react'

/**
 * Turns the steps of a mouse wheel into one glide. Only where there is a
 * mouse or trackpad and no request for less motion: phones and tablets
 * already scroll smoothly by themselves, and taking that over makes it worse.
 */
export default function SmoothScroll() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const q = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    const set = () => setOn(q.matches)
    set()
    q.addEventListener('change', set)
    return () => q.removeEventListener('change', set)
  }, [])
  return on ? <ReactLenis root options={{ lerp: 0.14, smoothWheel: true, syncTouch: false }} /> : null
}
