import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import SiteLink from '../layout/SiteLink'
import { BEATS, nightSky, part, STARS, starsOut } from './nightSky'
import { WRAP } from './styles'

const LINE = 'Bet you can’t type for 60 seconds without a mistake.'
/** The same line as it gets typed. `<` is backspace: four slips, each put right. */
const KEYS = 'Bet you cab<n’t type foe<r 60 seconsd<<ds without a mistaj<ke.'

/** What is on screen after each key, where the slips were, and the key that put each one right. */
function play() {
  const shown = ['']
  const slips: { from: number; to: number; step: number }[] = []
  let text = ''
  ;[...KEYS].forEach((k, i) => {
    if (k !== '<') text += k
    else {
      if (KEYS[i - 1] === '<') Object.assign(slips.at(-1)!, { from: text.length - 1, step: i + 1 })
      else slips.push({ from: text.length - 1, to: text.length, step: i + 1 })
      text = text.slice(0, -1)
    }
    shown.push(text)
  })
  return { shown, slips }
}
const { shown: SHOWN, slips: SLIPS } = play()
/** The rate the scene supposes, out loud. */
const A_MINUTE = STARS / 60
const LAST = SHOWN.length - 1
const WORDS = [...LINE.matchAll(/\S+/g)].map((m) => ({
  text: m[0],
  at: m.index,
  slip: SLIPS.find((s) => s.from >= m.index && s.from < m.index + m[0].length),
}))
const slipAt = (step: number) => BEATS.type[0] + (step / LAST) * (BEATS.type[1] - BEATS.type[0])

/** The dare, typed as far as key `n`. */
function Dare({ n }: { n: number }) {
  const text = SHOWN[n]
  const off = [...text].findIndex((c, i) => c !== LINE[i])
  const good = off < 0 ? text.length : off
  return (
    <>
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
              <span className="invisible">
                {w.slip ? (
                  <>
                    {w.text.slice(0, w.slip.from - w.at)}
                    <span data-slip>{w.text.slice(w.slip.from - w.at, w.slip.to - w.at)}</span>
                    {w.text.slice(w.slip.to - w.at)}
                  </>
                ) : (
                  w.text
                )}
              </span>
              <span className="absolute inset-0">
                {cut(w.at, end)}
                {slip && <span className="dare-slip">{slip}</span>}
                {here && <span className="caret" />}
              </span>
            </span>{' '}
          </span>
        )
      })}
    </>
  )
}

/**
 * A dare that can't get through its own sentence, on the way to the typing test.
 * The page holds while it plays: each slip streaks up and becomes a star, the
 * stars multiply into an hour's worth, then all of them turn out to be typos.
 */
export default function TryTest() {
  const reduce = useReducedMotion()
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dare = useRef<HTMLParagraphElement>(null)
  const number = useRef<HTMLSpanElement>(null)
  const minutes = useRef<HTMLSpanElement>(null)
  const inView = useInView(section)
  const [n, setN] = useState(0)
  const { scrollYProgress: p } = useScroll({ target: section, offset: ['start 0.75', 'end end'] })

  const count = (v: number) => {
    const out = Math.round(starsOut(v, SLIPS.length))
    if (number.current) number.current.textContent = String(out)
    const m = Math.max(1, Math.round(out / A_MINUTE))
    if (minutes.current) minutes.current.textContent = m === 60 ? 'in one hour of typing.' : `in ${m} ${m === 1 ? 'minute' : 'minutes'} of typing.`
  }

  useMotionValueEvent(p, 'change', (v) => {
    setN(Math.round(part(v, ...BEATS.type) * LAST))
    count(v)
  })

  const dareOut = useTransform(p, [0.47, 0.53], [1, 0])
  const dareY = useTransform(p, [0.47, 0.53], [0, -60])
  const countIn = useTransform(p, [0.51, 0.56, 0.745, 0.775], [0, 1, 1, 0])
  const countY = useTransform(p, [0.51, 0.56, 0.745, 0.775], [60, 0, 0, -60])
  const closeIn = useTransform(p, [0.785, 0.84], [0, 1])
  const closeY = useTransform(p, [0.785, 0.84], [60, 0])
  const cloudsY = useTransform(p, [0.42, 0.78], ['0%', '46%'])

  useLayoutEffect(() => {
    const el = canvas.current
    const box = stage.current
    if (!el || !box) return
    const sky = nightSky(el)
    const measure = () => {
      const at = box.getBoundingClientRect()
      const inside = (r: DOMRect) => new DOMRect(r.x - at.x, r.y - at.y, r.width, r.height)
      // the lines slide as they come and go; measure them at rest
      const drift = (m: HTMLElement | null) => (m ? new DOMMatrix(getComputedStyle(m).transform).m42 : 0)
      const from = [...(dare.current?.querySelectorAll('[data-slip]') ?? [])].map((s, i) => {
        const r = inside(s.getBoundingClientRect())
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 - drift(dare.current), at: slipAt(SLIPS[i].step) }
      })
      const words = [...box.querySelectorAll<HTMLElement>('[data-quiet]')].map((el) => {
        const r = inside(el.getBoundingClientRect())
        r.y -= drift(el.closest<HTMLElement>('.dare-words > *'))
        return r
      })
      sky.layout(box.clientWidth, box.clientHeight, from, words)
      sky.draw(reduce ? 1 : p.get(), 0)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(box)
    void document.fonts.ready.then(measure)
    let frame = 0
    const tick = (time: number) => {
      sky.draw(p.get(), time)
      frame = requestAnimationFrame(tick)
    }
    if (inView && !reduce) frame = requestAnimationFrame(tick)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [inView, reduce, p])

  // the counter and the typed line start from wherever the page was opened
  useEffect(() => {
    count(p.get())
  }, [p])

  return (
    <section ref={section} className={`band-dark dare relative ${reduce ? '' : 'dare-long'}`}>
      <h2 className="sr-only">{LINE}</h2>
      <p className="sr-only">
        Slip five times a minute and an hour of typing has {STARS} typos in it. How many are yours?
      </p>
      <div ref={stage} className="dare-stage sticky top-0 isolate overflow-hidden">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 h-full w-full" />
        <motion.div aria-hidden className="dare-clouds" style={{ y: reduce ? '46%' : cloudsY }}>
          <picture>
            <source media="(max-width: 599px)" srcSet="/media/noma-clouds-night-tall.webp" />
            <img src="/media/noma-clouds-night-wide.webp" width={1920} height={868} alt="" loading="lazy" decoding="async" draggable={false} />
          </picture>
        </motion.div>

        <div aria-hidden className={`${WRAP} dare-words`}>
          {!reduce && (
            <>
              <motion.p ref={dare} style={{ opacity: dareOut, y: dareY }} className="dare-line font-wide font-semibold text-white">
                <Dare n={n} />
              </motion.p>
              <motion.div style={{ opacity: countIn, y: countY }}>
                <p data-quiet className="dare-say w-fit font-medium text-white">Say you slip five times a minute.</p>
                <p className="dare-number font-wide font-semibold text-white">
                  <span ref={number} className="tnum">
                    {SLIPS.length}
                  </span>
                </p>
                <p data-quiet className="dare-say w-fit font-medium text-white">
                  <span ref={minutes}>in 1 minute of typing.</span>
                </p>
              </motion.div>
            </>
          )}
          <motion.div data-quiet style={reduce ? undefined : { opacity: closeIn, y: closeY }}>
            <p className="dare-line font-wide font-semibold text-white">
              Every one of those stars is a <span className="dare-slip">typo.</span>
            </p>
            <p className="dare-say mt-6 font-medium text-white">
              That’s one hour, at five slips a minute. <span className="inline-block">How many are yours?</span>
            </p>
          </motion.div>
        </div>

        <div className={`${WRAP} dare-go`}>
          <SiteLink
            href="/typing-test"
            className="inline-flex h-[60px] items-center whitespace-nowrap rounded-[10px] bg-white px-9 text-[17px] font-semibold text-[#0b1533] transition-opacity hover:opacity-90"
          >
            Prove me wrong
          </SiteLink>
        </div>
      </div>
    </section>
  )
}
