import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import TruePress from '../ui/TruePress'
import { BODY, H2 } from './styles'

const PARTS = [
  {
    title: 'Hold the navy key and talk.',
    body: 'Say it instead of typing it. It works with the dictation app you already use, through your computer’s own mic. There’s no microphone in Noma.',
  },
  {
    title: 'See True Press working.',
    body: 'The light in the corner fills as it gets used to your hands. It pulses once when a key you clipped is ignored.',
  },
] as const

/** The voice wave printed on the key: each bar's place and height, as shares of the key. */
const BARS = [
  [33.7, 9.7],
  [40.7, 21.9],
  [48, 34],
  [55.2, 16.3],
  [62.3, 9.7],
]

/** The top right corner on a sunlit desk, doing the two things it does, one after the other. */
export default function Corner() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { amount: 0.4 })
  const [at, setAt] = useState(0)
  const [chosen, setChosen] = useState(false)
  const on = inView && !reduce
  useEffect(() => {
    if (!on || chosen) return
    const t = window.setInterval(() => setAt((a) => (a + 1) % 2), 4800)
    return () => window.clearInterval(t)
  }, [on, chosen])

  return (
    <section ref={ref} id="features" className="band-dark corner-stage relative isolate overflow-hidden">
      <img
        src="/media/noma-corner-desk.webp"
        srcSet="/media/noma-corner-desk-sm.webp 1100w, /media/noma-corner-desk.webp 2200w"
        sizes="(min-width: 768px) 100vw, 180vw"
        width={2200}
        height={1238}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="absolute inset-0 -z-10 h-full w-full select-none object-cover"
      />
      <div className="corner-board relative" data-at={on ? at : undefined}>
        <span aria-hidden className="corner-shadow" />
        <img
          src="/media/noma-corner-board.webp"
          width={1200}
          height={776}
          alt="Concept render of the right side of the graphite keyboard from above: a navy key with a voice wave under a cut aluminum corner with a thin line of light."
          loading="lazy"
          decoding="async"
          draggable={false}
          className="relative block h-auto w-full select-none"
        />
        <span aria-hidden className="corner-light" />
        <span aria-hidden className="corner-key">
          {BARS.map(([x, h], i) => (
            <span key={x} style={{ left: `${x}%`, height: `${h}%`, top: `${48.3 - h / 2}%`, animationDelay: `${-i * 0.23}s` }} />
          ))}
        </span>
      </div>
      <div id="talk" className="corner-words">
        {PARTS.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-pressed={i === at}
            onClick={() => {
              setAt(i)
              setChosen(true)
            }}
            className={`block w-full rounded-[10px] text-left transition-opacity duration-500 ${i ? 'mt-10' : ''} ${i === at || !on ? '' : 'opacity-60 hover:opacity-100'}`}
          >
            <span className={`${H2} corner-title block`}><TruePress text={s.title} /></span>
            <span className={`${BODY} mt-3 block !text-ink`}>{s.body}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
