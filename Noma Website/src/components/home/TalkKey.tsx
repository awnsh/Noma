import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import Reveal from '../ui/Reveal'

/**
 * The navy key's first job (2026-12-22): hold it to start any voice
 * dictation tool the person likes, then type to finish. It sits below the tuning on
 * purpose, because tuning is the reason to buy and this is the extra. The
 * keyboard has no microphone, and the page says so.
 */

const SAID = 'can we move the call to monday i need another day'.split(' ')
const TYPED = 'Can we move Friday’s call to Monday? I need one more day.'

// the drawing's timeline, in ticks of 60 ms
const TICK = 60
const PER_WORD = 5
const TALK_END = SAID.length * PER_WORD + 6
const TYPE_START = TALK_END + 10
const LOOP = TYPE_START + TYPED.length + 60
const BARS = [28, 64, 100, 48, 28]

export default function TalkKey() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.5 })
  const [t, setT] = useState(0)

  useEffect(() => {
    if (reduce || !inView) return
    const id = window.setInterval(() => setT((n) => (n + 1) % LOOP), TICK)
    return () => window.clearInterval(id)
  }, [inView, reduce])

  const now = reduce ? LOOP : t
  const talking = !reduce && t > 0 && t < TALK_END
  const words = Math.ceil(now / PER_WORD)
  const letters = now - TYPE_START

  return (
    <section id="talk" className="scroll-mt-20 border-t border-line">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-8 sm:py-32 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="label-xs text-accent">The navy key</p>
          <h2 className="font-wide mt-4 text-[clamp(1.9rem,4.2vw,3.25rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
            <span className="block">Say the rough draft.</span> <span className="block">Type the real one.</span>
          </h2>
          <p className="mt-5 max-w-[44ch] text-pretty text-[clamp(1rem,1.3vw,1.15rem)] leading-relaxed text-muted">
            Hold the navy key and talk.{' '}
            <span className="text-ink">It works with any voice dictation tool you like,</span> through your computer’s own
            mic. Then type to get it right.
          </p>
          <p className="mt-4 text-[15px] font-semibold text-ink">There’s no microphone in Noma.</p>
        </Reveal>

        <Reveal delay={0.08}>
          <div ref={ref} aria-hidden className="flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
            <div className="shrink-0 rounded-[26px] bg-[#0c0c0e] p-2.5 shadow-[inset_0_0_0_1px_var(--color-line)]">
              <div
                className="flex h-28 w-28 items-center justify-center gap-[7px] rounded-[18px] border-t border-white/20 bg-[#1d3366] transition-transform duration-200"
                style={{ transform: talking ? 'translateY(3px) scale(.975)' : 'none' }}
              >
                {BARS.map((h, i) => (
                  <span
                    key={i}
                    className="w-[5px] rounded-full bg-[#ecf0f8] transition-[height] duration-100"
                    style={{ height: talking ? 10 + 34 * Math.abs(Math.sin(t * 0.55 + i * 1.7)) : h * 0.44 }}
                  />
                ))}
              </div>
            </div>

            <div className="w-full min-w-0 text-[17px] leading-relaxed sm:text-[18px]">
              <p className="label-xs text-faint">You say</p>
              <p className="mt-2 text-muted">
                {SAID.map((w, i) => (
                  <span key={i} className="transition-opacity duration-200" style={{ opacity: i < words ? 1 : 0 }}>
                    {w}{' '}
                  </span>
                ))}
              </p>
              <p className="label-xs mt-6 border-t border-line pt-6 text-faint">You type</p>
              <p className="mt-2 font-medium text-ink">
                {TYPED.slice(0, Math.max(0, letters))}
                <span style={{ opacity: 0 }}>{TYPED.slice(Math.max(0, letters))}</span>
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
