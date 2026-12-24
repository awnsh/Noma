import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import SiteLink from '../layout/SiteLink'
import { WRAP } from './styles'

const LINE = 'Bet you can’t type for 60 seconds without a mistake.'
/** The same line as it gets typed. `<` is backspace: four slips, each put right. */
const KEYS = 'Bet you cab<n’t type foe<r 60 seconsd<<ds without a mistaj<ke.'

/** What is on screen after each key, and where the slips were. */
function play() {
  const shown = ['']
  const slips: [from: number, to: number][] = []
  let text = ''
  for (const k of KEYS) {
    if (k === '<') {
      const back = shown.at(-1)!.length < (shown.at(-2)?.length ?? 0)
      if (!back) slips.push([text.length - 1, text.length])
      else slips[slips.length - 1][0] = text.length - 1
      text = text.slice(0, -1)
    } else text += k
    shown.push(text)
  }
  return { shown, slips }
}
const { shown: SHOWN, slips: SLIPS } = play()
const LAST = SHOWN.length - 1
const WORDS = [...LINE.matchAll(/\S+/g)].map((m) => ({
  text: m[0],
  at: m.index,
  slip: SLIPS.find(([from]) => from >= m.index && from < m.index + m[0].length),
}))

function pace(n: number) {
  const next = KEYS[n]
  const last = KEYS[n - 1]
  if (n === 0) return 350
  // a beat to notice, then a quick fix
  if (next === '<') return last === '<' ? 90 : 230
  if (last === '<') return 130
  return 52 + ((n * 37) % 5) * 13 + (last === ' ' ? 30 : 0)
}

/** A dare that can't get through its own sentence, on the way to the typing test. */
export default function TryTest() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { amount: 0.5 })
  const [step, setStep] = useState(0)
  const n = reduce ? LAST : step

  useEffect(() => {
    if (reduce || !inView || step >= LAST) return
    const t = window.setTimeout(() => setStep(step + 1), pace(step))
    return () => window.clearTimeout(t)
  }, [reduce, inView, step])

  const text = SHOWN[n]
  const right = [...text].findIndex((c, i) => c !== LINE[i])
  const good = right < 0 ? text.length : right
  return (
    <section ref={ref} className={`band-dark dare relative isolate flex flex-col overflow-hidden ${n === LAST ? 'dare-done' : ''}`}>
      <picture aria-hidden className="dare-clouds">
        <source media="(max-width: 599px)" srcSet="/media/noma-clouds-night-tall.webp" />
        <img src="/media/noma-clouds-night-wide.webp" width={1920} height={868} alt="" loading="lazy" decoding="async" draggable={false} />
      </picture>
      <div className={`${WRAP} flex grow flex-col justify-between gap-14 pb-14 pt-24 sm:pb-20 sm:pt-28`}>
        <h2 className="dare-line font-wide font-semibold text-white">
          <span className="sr-only">{LINE}</span>
          <span aria-hidden>
            {WORDS.map((w) => {
              const end = w.at + w.text.length
              const slip = good >= w.at && good < end ? text.slice(good) : ''
              const to = good + slip.length
              const here = n > 0 && n < LAST && to >= w.at && to <= end
              const cut = (from: number, until: number) => LINE.slice(Math.min(from, good), Math.min(until, good))
              return (
                <span key={w.at}>
                  {/* the whole word holds its place, unseen, so nothing moves as it is typed */}
                  <span className="relative inline-block whitespace-nowrap">
                    <span className="invisible">{w.text}</span>
                    <span className="absolute inset-0">
                      {w.slip ? (
                        <>
                          {cut(w.at, w.slip[0])}
                          <span className="dare-mark">{cut(...w.slip)}</span>
                          {cut(w.slip[1], end)}
                        </>
                      ) : (
                        cut(w.at, end)
                      )}
                      {slip && <span className="dare-slip">{slip}</span>}
                      {here && <span className="caret" />}
                    </span>
                  </span>{' '}
                </span>
              )
            })}
          </span>
        </h2>
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <p className="text-balance text-[19px] font-medium leading-snug text-white sm:text-[22px] xl:text-[24px]">
            <span className="dare-after block">I slipped {SLIPS.length} times just typing that.</span>
            I’ll count yours, even the ones you fix so fast you forget them.
          </p>
          <SiteLink
            href="/typing-test"
            className="inline-flex h-[60px] shrink-0 items-center self-start whitespace-nowrap rounded-[10px] bg-white px-9 text-[17px] font-semibold text-[#14244d] transition-opacity hover:opacity-90 sm:self-auto"
          >
            Prove me wrong
          </SiteLink>
        </div>
      </div>
    </section>
  )
}
