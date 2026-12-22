import { useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion'
import KeyFit, { type Fit } from './KeyFit'


/**
 * What adaptive typing means for the person typing, in three beats
 * (2026-12-21, replacing the switchable feel). Each beat is something they
 * would notice, never the feature's name:
 *   1. soft presses still count
 *   2. keys brushed by accident stay quiet
 *   3. it keeps fitting as they change
 * All three light up keys on the real board (KeyFit.tsx). Per key, not per
 * finger: it never knows which finger pressed a key, only how that key gets
 * pressed (the user's call, 2026-11-12).
 *
 * On large screens the section pins and scroll moves through the beats,
 * crossfading copy and visual together. On phones and tablets (and before
 * hydration) the beats simply stack, which is sturdier than pinning there.
 */

type Beat = { eyebrow: string; title: string; body: ReactNode; fit: Fit; alt: string; note: string }

const BEATS: Beat[] = [
  {
    eyebrow: '01 · Soft presses',
    title: 'Press softly. It still types.',
    body: (
      <>
        Some keys never get a full press, like the ones your little fingers reach for. Noma notices which ones and
        makes them answer sooner. <span className="text-ink">Fewer missing letters to go back for.</span>
      </>
    ),
    fit: 'soft',
    alt: 'Concept render of the Noma keyboard from above, with Q, W, A, S, Z and P lit blue: the keys that now answer sooner.',
    note: 'Blue keys now answer to a lighter press.',
  },
  {
    eyebrow: '02 · Stray touches',
    title: 'Brush a key. Nothing happens.',
    body: (
      <>
        Reach for one letter and it’s easy to catch the one beside it. Noma learns which keys you clip by accident and
        asks for a firmer press there. <span className="text-ink">Fewer letters you never meant to type.</span>
      </>
    ),
    fit: 'brush',
    alt: 'Concept render of the Noma keyboard from above, with R, G, H, B and N outlined in white: the keys that now need a firmer press.',
    note: 'White keys now wait for a firmer press.',
  },
  {
    eyebrow: '03 · Over time',
    title: 'The longer you type, the closer it fits.',
    body: (
      <>
        Cold hands, a new desk, the end of a long week: how you type changes. Noma keeps adjusting in small steps you
        never have to think about. <span className="text-ink">No settings to learn, no test to take, no app needed.</span>
      </>
    ),
    fit: 'all',
    alt: 'Concept render of the Noma keyboard from above, with every letter key lit and showing its own setting.',
    note: 'Every key ends up set for you, and no two people’s boards end up the same.',
  },
]

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia('(min-width: 1024px)')
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
function useIsLarge() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia('(min-width: 1024px)').matches,
    () => false,
  )
}

function Visual({ i, active }: { i: number; active: boolean }) {
  const b = BEATS[i]
  return (
    <div>
      <KeyFit fit={b.fit} active={active} alt={b.alt} />
      <p className="mt-4 text-center text-[13px] text-faint">
        {b.note}
        <span className="hidden sm:inline"> Numbers show how far down each key types, in mm.</span>
      </p>
    </div>
  )
}

function Copy({ beat, index }: { beat: Beat; index: number }) {
  return (
    <div>
      <p className="label-xs text-accent">{beat.eyebrow}</p>
      <h2 className="font-wide mt-4 max-w-[14ch] text-balance text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
        {beat.title}
      </h2>
      <p className="mt-5 max-w-[38ch] text-pretty text-[17px] leading-relaxed text-muted">{beat.body}</p>
      <span className="sr-only">Step {index + 1} of {BEATS.length}</span>
    </div>
  )
}

/**
 * One beat in the pinned stack. The crossfade is a plain CSS transition on
 * the active beat (scroll picks which beat is active). An earlier version
 * mapped scroll progress straight onto opacity, but framer's accelerated
 * scroll animations left stale beats visible.
 */
function PinnedBeat({ i, active }: { i: number; active: boolean }) {
  return (
    <div
      // outgoing beat leaves quickly; incoming waits for it, so copy never overlaps
      className={`absolute inset-0 grid items-center gap-12 transition-opacity ease-out lg:grid-cols-[0.8fr_1.2fr] ${
        active ? 'opacity-100 delay-200 duration-500' : 'pointer-events-none opacity-0 delay-0 duration-200'
      }`}
      aria-hidden={!active}
    >
      <div
        className={`transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] ${active ? 'translate-y-0' : 'translate-y-4'}`}
      >
        <Copy beat={BEATS[i]} index={i} />
      </div>
      <div className="min-w-0">
        <Visual i={i} active={active} />
      </div>
    </div>
  )
}

export default function Explainer() {
  const large = useIsLarge()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [active, setActive] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    const i = Math.min(BEATS.length - 1, Math.floor(p * BEATS.length))
    if (i !== active) setActive(i)
  })
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1])

  if (!large) {
    return (
      <section id="how" ref={ref} className="scroll-mt-20">
        {BEATS.map((beat, i) => (
          <div key={i} className={`mx-auto max-w-6xl px-4 py-16 sm:px-8 sm:py-24 ${i ? 'border-t border-line' : ''}`}>
            <Copy beat={beat} index={i} />
            <div className="mt-10">
              <Visual i={i} active />
            </div>
          </div>
        ))}
      </section>
    )
  }

  return (
    <section id="how" ref={ref} className="relative scroll-mt-0" style={{ height: `${BEATS.length * 150}vh` }}>
      <div className="sticky top-0 flex h-screen items-center overflow-hidden pt-16">
        <div className="relative mx-auto h-[min(78vh,720px)] w-full max-w-6xl px-8">
          {BEATS.map((_, i) => (
            <PinnedBeat key={i} i={i} active={active === i} />
          ))}
        </div>

        {/* progress through the three beats */}
        <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-4">
          {BEATS.map((b, i) => (
            <span
              key={i}
              className={`label-xs transition-colors duration-300 ${active === i ? 'text-ink' : 'text-faint'}`}
            >
              {b.eyebrow.split(' · ')[1]}
            </span>
          ))}
          <span className="relative ml-2 h-px w-24 bg-line">
            <motion.span className="absolute inset-0 origin-left bg-accent" style={{ scaleX: bar }} />
          </span>
        </div>
      </div>
    </section>
  )
}
