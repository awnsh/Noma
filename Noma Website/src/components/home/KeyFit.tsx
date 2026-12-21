import { useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'

/**
 * The left of the real keyboard, with the keys that adjust lit up
 * (2026-12-21). One picture, three states, one per explainer beat:
 *   soft   keys pressed softly answer sooner
 *   brush  keys caught by accident ask for a firmer press
 *   all    every letter has settled at its own point
 * Lit keys are positioned in % of the crop (design/renders/
 * noma-low-top-dark.png, x 95..1060, y 192..628; keys are 80.2 px apart).
 */

export type Fit = 'soft' | 'brush' | 'all'

const VIEW = { x: 95, y: 192, w: 965, h: 436 }
const ROWS = [
  { keys: 'QWERTYUIOP', x: 226, y: 286 },
  { keys: 'ASDFGHJKL', x: 255, y: 372 },
  { keys: 'ZXCVBNM', x: 295, y: 457 },
]
const PITCH = 80.2
const KEY = { w: 72, h: 74 }

/** Example depths in mm. Illustration only, not measurements. */
const SOFT: Record<string, number> = { Q: 1.2, A: 1.0, Z: 1.3, P: 1.2, W: 1.5, S: 1.4 }
const BRUSH: Record<string, number> = { R: 2.6, G: 2.7, H: 2.8, B: 2.5, N: 2.6 }
const REST: Record<string, number> = {
  E: 1.8, T: 2.1, Y: 2.2, U: 1.9, I: 1.7, O: 1.6, D: 1.7, F: 1.9, J: 1.9, K: 1.8, L: 1.5, X: 1.6, C: 1.8, V: 2.2, M: 1.9,
}
const DEPTHS: Record<Fit, Record<string, number>> = { soft: SOFT, brush: BRUSH, all: { ...REST, ...SOFT, ...BRUSH } }

export default function KeyFit({ fit, active, alt }: { fit: Fit; active: boolean; alt: string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.4 })
  const on = reduce || (active && inView)
  const depths = DEPTHS[fit]
  let n = 0

  return (
    <div ref={ref} className="relative w-full" style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}>
      <img
        src="/media/noma-low-keys.webp"
        srcSet="/media/noma-low-keys-sm.webp 965w, /media/noma-low-keys.webp 1930w"
        sizes="(min-width: 1024px) 680px, 100vw"
        alt={alt}
        width={1930}
        height={872}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="keys-fade absolute inset-0 h-full w-full select-none"
      />
      {ROWS.flatMap((row) =>
        [...row.keys].map((k, i) => {
          const mm = depths[k]
          if (mm === undefined) return null
          const delay = reduce ? 0 : 0.35 + n++ * 0.05
          const firmer = mm > 2
          return (
            <motion.span
              key={k}
              aria-hidden
              className={`tnum absolute flex items-start justify-end rounded-[4px] border p-[3px] text-[11px] font-semibold leading-none sm:rounded-md sm:p-1.5 ${
                firmer ? 'border-ink/70 bg-ink/10 text-ink' : 'border-accent bg-accent/20 text-accent'
              }`}
              style={{
                left: `${((row.x + i * PITCH - VIEW.x) / VIEW.w) * 100}%`,
                top: `${((row.y - VIEW.y) / VIEW.h) * 100}%`,
                width: `${(KEY.w / VIEW.w) * 100}%`,
                height: `${(KEY.h / VIEW.h) * 100}%`,
              }}
              initial={false}
              animate={{ opacity: on ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 0.45, delay: on ? delay : 0, ease: [0.25, 1, 0.5, 1] }}
            >
              <span className="hidden sm:inline">{mm.toFixed(1)}</span>
            </motion.span>
          )
        }),
      )}
    </div>
  )
}
