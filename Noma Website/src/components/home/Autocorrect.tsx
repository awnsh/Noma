import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { useHeaderBand } from '../../lib/heroTheme'
import { PRESSED } from './pressedKeys'
import { useTyped } from './useTyped'
import { BODY, H2, WRAP } from './styles'

// what was meant, and what the fingers hit: always the key next door, so both are the same length
const MEANT = 'Running late. Start without me, save me a seat.'
const HIT = 'Runnimg late. Start withput me, savr me a seat.'

/** The words with where each one starts. */
const WORDS = MEANT.split(' ').map((word, i, all) => ({ word, from: all.slice(0, i).join(' ').length + (i ? 1 : 0) }))

const TALL = '(max-aspect-ratio: 6/5)'
const PHONE = '(max-width: 599px) and (max-aspect-ratio: 6/5)'
type Shape = keyof typeof PRESSED

/** Which framing of the scene the window gets. The picture itself is chosen by the browser; this is for its keys. */
function useShape(): Shape | undefined {
  const [shape, setShape] = useState<Shape>()
  useEffect(() => {
    const phone = window.matchMedia(PHONE)
    const tall = window.matchMedia(TALL)
    const set = () => setShape(phone.matches ? 'tall' : tall.matches ? 'mid' : 'wide')
    set()
    phone.addEventListener('change', set)
    tall.addEventListener('change', set)
    return () => {
      phone.removeEventListener('change', set)
      tall.removeEventListener('change', set)
    }
  }, [])
  return shape
}

/**
 * Autocorrect at work: the neighbour of the right key goes down, and its
 * letter turns into the right one on the spot. Turning it off leaves the
 * slips in. The keys are renders of the same scene with that key pressed. It
 * shows only the result; how the keyboard decides is kept off the page.
 */
export default function Autocorrect() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')
  const shape = useShape()
  const inView = useInView(ref, { amount: 0.4 })
  const [on, setOn] = useState(true)
  const [chosen, setChosen] = useState(false)
  const [typed, setN] = useTyped(HIT, inView && !reduce)
  const n = reduce ? HIT.length : typed
  const done = n >= HIT.length
  const down = done ? '' : HIT.slice(n - 1, n).toLowerCase()

  // plays again until someone takes over the switch
  useEffect(() => {
    if (!done || reduce || !inView || chosen) return
    const t = window.setTimeout(() => setN(0), 5000)
    return () => window.clearTimeout(t)
  }, [done, reduce, inView, chosen, setN])

  return (
    <section ref={ref} id="autocorrect" className="band-sky fix-stage relative isolate overflow-hidden">
      <div className="fix-scene absolute inset-0 -z-10">
        <div className="fix-frame">
          <picture>
            <source media={PHONE} srcSet="/media/noma-clouds-tall.webp" />
            <source media={TALL} srcSet="/media/noma-clouds-mid.webp" />
            <img
              src="/media/noma-clouds-wide.webp"
              width={2400}
              height={1350}
              alt="Concept render of the graphite Noma keyboard above the clouds in low sun, its keys going down as a sentence is typed."
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute inset-0 h-full w-full select-none"
            />
          </picture>
          {shape &&
            Object.entries(PRESSED[shape]).map(([k, [x, y, w, h, sx, sy, px, py]]) => (
              <span
                key={shape + k}
                aria-hidden
                className={`fix-key ${k === down ? 'is-down' : ''}`}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  width: `${w}%`,
                  height: `${h}%`,
                  backgroundImage: `url(/media/noma-clouds-${shape}-keys.webp)`,
                  backgroundSize: `${sx}% ${sy}%`,
                  backgroundPosition: `${px}% ${py}%`,
                }}
              />
            ))}
        </div>
      </div>
      <div className={`${WRAP} fix-words`}>
        <h2 className={`${H2} max-w-[16ch]`}>Autocorrect, built into the keyboard.</h2>
        <p className={`${BODY} mt-5 max-w-[40ch] !text-ink sm:text-[18px]`}>
          It knows the word you’re going for. Hit the wrong key and the right letter lands instantly.
        </p>
        <div role="group" aria-label="Autocorrect" className="mt-6 flex gap-2">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={v === on}
              onClick={() => {
                setOn(v)
                setChosen(true)
              }}
              className={`h-11 whitespace-nowrap rounded-[10px] border px-3 text-[15px] font-semibold min-[360px]:px-4 transition-colors ${
                v === on ? 'border-navy bg-navy text-white' : 'border-ink/60 text-ink hover:border-ink'
              }`}
            >
              {v ? 'Autocorrect on' : 'Autocorrect off'}
            </button>
          ))}
        </div>
        <p className="fix-line font-wide font-medium text-ink">
          <span className="sr-only">{on ? MEANT : HIT}</span>
          <span aria-hidden>
            {WORDS.map(({ word, from }) => {
              const end = from + word.length
              return (
                <span key={from}>
                  <span className="whitespace-nowrap">
                    {[...word].map((right, i) => {
                      const at = from + i
                      const hit = HIT[at]
                      const caret = at === n && !reduce && <span className="caret" />
                      if (at >= n || hit === right)
                        return (
                          <span key={at}>
                            {caret}
                            <span className={at < n ? '' : 'invisible'}>{on ? right : hit}</span>
                          </span>
                        )
                      return on ? (
                        <span key={at} className="fix-letter">
                          <span className="fix-right">{right}</span>
                          <span className="fix-slip">{hit}</span>
                        </span>
                      ) : (
                        <span key={at} className="fix-wrong">
                          {hit}
                        </span>
                      )
                    })}
                    {end === n && !reduce && <span className="caret" />}
                  </span>{' '}
                </span>
              )
            })}
          </span>
        </p>
      </div>
    </section>
  )
}
