import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { BODY, H2, WRAP } from './styles'

/** Where each cap is cut from the strip, and the middle of its stem, as shares of the picture's width. */
const CELLS = [0, 14.015, 23.064, 31.983, 40.804, 49.69, 58.739, 67.821, 76.936, 85.854, 100]
const MID = [9.47, 18.49, 27.54, 36.52, 45.48, 54.49, 63.44, 72.43, 81.44, 90.46]
const REST = 71.65
const TRAVEL = 6.7

const HANDS = [
  { name: 'Light hands', at: [0.1, 0.3, 0.16, 0.44, 0.28, 0.12, 0.4, 0.2, 0.34, 0.08] },
  { name: 'Heavy hands', at: [0.5, 0.78, 0.6, 0.86, 0.72, 0.56, 0.88, 0.66, 0.8, 0.46] },
  { name: 'Long nails', at: [0.84, 0.52, 0.24, 0.1, 0.4, 0.62, 0.14, 0.32, 0.6, 0.86] },
] as const

// an easy run over the keys, one hand and then the other
const RUN = [3, 6, 2, 8, 4, 7, 0, 5, 9, 1, 6, 3, 8, 2, 5, 7]

/** Ten keys from the side, each with its own line. Changing hands moves every line. */
export default function TenKeys() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { amount: 0.4 })
  const [hand, setHand] = useState(0)
  const [chosen, setChosen] = useState(false)
  const [step, setStep] = useState(-1)
  const on = inView && !reduce

  useEffect(() => {
    if (!on) return
    const t = window.setInterval(() => setStep((s) => s + 1), 230)
    return () => window.clearInterval(t)
  }, [on])
  useEffect(() => {
    if (!on || chosen) return
    const t = window.setInterval(() => setHand((h) => (h + 1) % HANDS.length), 5200)
    return () => window.clearInterval(t)
  }, [on, chosen])

  const at = HANDS[hand].at
  const down = on && step >= 0 ? RUN[step % RUN.length] : -1

  return (
    <section ref={ref} className="band-dark row-stage relative isolate overflow-hidden">
      <div className="row-pic absolute">
        <img
          src="/media/noma-row-plate.webp"
          srcSet="/media/noma-row-plate-sm.webp 1500w, /media/noma-row-plate.webp 2600w"
          sizes="(min-width: 768px) 110vw, 230vw"
          width={2600}
          height={1114}
          alt="Concept render of ten blank keys in a row, seen from the side at dusk by the water."
          loading="lazy"
          decoding="async"
          draggable={false}
          className="row-plate absolute inset-0 h-full w-full select-none"
        />
        {MID.map((x, i) => (
          <motion.span
            key={x}
            aria-hidden
            className="absolute top-0 h-[3px] bg-ink"
            style={{ left: `${x - 4.1}%`, width: '8.2%' }}
            initial={false}
            animate={{ y: `${REST + at[i] * TRAVEL}cqh`, scaleY: down === i ? 2 : 1 }}
            transition={reduce ? { duration: 0 } : { y: { duration: 0.8, delay: i * 0.035, ease: [0.22, 1, 0.36, 1] }, scaleY: { duration: 0.12 } }}
          />
        ))}
        {MID.map((x, i) => (
          <motion.span
            key={x}
            aria-hidden
            className="row-cap absolute"
            style={{
              left: `${CELLS[i]}%`,
              width: `${CELLS[i + 1] - CELLS[i]}%`,
              backgroundSize: `${10000 / (CELLS[i + 1] - CELLS[i])}% 100%`,
              backgroundPosition: `${(CELLS[i] / (100 - (CELLS[i + 1] - CELLS[i]))) * 100}% 0`,
            }}
            initial={false}
            animate={{ y: down === i ? `${Math.min(1, at[i] + 0.14) * TRAVEL}cqh` : '0cqh' }}
            transition={{ duration: down === i ? 0.11 : 0.24, ease: [0.3, 0, 0.3, 1] }}
          />
        ))}
      </div>
      <div className={`${WRAP} relative pt-20 sm:pt-24`}>
        <h2 className={`${H2} max-w-[14ch]`}>Your keys won’t match anyone else’s.</h2>
        <p className={`${BODY} mt-5 max-w-[42ch] !text-ink sm:text-[18px]`}>
          The ones you hit hard and the ones you barely brush each get their own line. Pick a pair of hands.
        </p>
        <div role="group" aria-label="Whose hands" className="mt-6 flex flex-wrap gap-1.5 sm:gap-2">
          {HANDS.map((h, i) => (
            <button
              key={h.name}
              type="button"
              aria-pressed={i === hand}
              onClick={() => {
                setHand(i)
                setChosen(true)
              }}
              className={`h-11 rounded-[10px] border px-3 text-[14px] sm:px-4 sm:text-[15px] font-semibold transition-colors ${
                i === hand ? 'border-ink bg-ink text-[#16213a]' : 'border-ink/50 text-ink hover:border-ink'
              }`}
            >
              {h.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
