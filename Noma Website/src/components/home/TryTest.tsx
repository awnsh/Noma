import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import SiteLink from '../layout/SiteLink'
import { drawStars } from './nightSky'
import { WRAP } from './styles'

const LINE = 'Bet you can’t type for 60 seconds without a mistake.'
const WORDS = LINE.split(' ')
/** The scroll, as a share of the scene, over which the words come out of the dark. */
const FROM = 0.12
const TO = 0.68
const STEP = (TO - FROM) / WORDS.length
/** The last word arrives with a mistake in it, and is put right here. */
const FIXED = 0.8

function Word({ p, i, children }: { p: MotionValue<number>; i: number; children: React.ReactNode }) {
  const at = FROM + i * STEP
  const opacity = useTransform(p, [at, at + STEP * 1.6], [0.13, 1])
  return <motion.span style={{ opacity }}>{children}</motion.span>
}

/**
 * The way to the typing test: a night over the site's clouds, and one short
 * scroll that brings the dare out of the dark word by word, down to a last
 * word with a slip in it.
 */
export default function TryTest() {
  const reduce = useReducedMotion()
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const stars = useRef<HTMLCanvasElement>(null)
  const moon = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({ target: section, offset: ['start 0.6', 'end end'] })
  const [slip, setSlip] = useState(true)
  useMotionValueEvent(p, 'change', (v) => setSlip(v < FIXED))

  const end = useTransform(p, [FIXED, 0.92], [0, 1])
  const endY = useTransform(p, [FIXED, 0.92], [18, 0])

  useEffect(() => {
    const box = stage.current
    if (!box) return
    const draw = () => {
      if (!stars.current || !moon.current) return
      drawStars(stars.current, box.clientWidth, box.clientHeight, { x: moon.current.offsetLeft, y: moon.current.offsetTop, r: moon.current.offsetWidth / 2 })
    }
    const watch = new ResizeObserver(draw)
    watch.observe(box)
    return () => watch.disconnect()
  }, [])

  const wrong = slip && !reduce
  return (
    <section ref={section} className={`band-dark dare relative ${reduce ? '' : 'dare-long'}`}>
      <div ref={stage} className="dare-stage sticky top-0 isolate overflow-hidden">
        <div aria-hidden className="dare-sky">
          <canvas ref={stars} />
          <div ref={moon} className="dare-moon">
            <img src="/media/noma-moon.webp" width={256} height={256} alt="" loading="lazy" decoding="async" draggable={false} />
          </div>
          <picture>
            <source media="(max-width: 599px)" srcSet="/media/noma-night-tall.webp" />
            <img src="/media/noma-night-wide.webp" width={1920} height={868} alt="" loading="lazy" decoding="async" draggable={false} className="dare-clouds" />
          </picture>
        </div>

        <div className={`${WRAP} dare-body`}>
          <h2 className="dare-line font-wide font-semibold text-white">
            <span className="sr-only">{LINE}</span>
            <span aria-hidden>
              {WORDS.map((word, i) => {
                const last = i === WORDS.length - 1
                const text = last ? (
                  // the right word always holds the space, so putting it right moves nothing
                  <span className="relative inline-block">
                    <span className={wrong ? 'invisible' : undefined}>{word}</span>
                    {wrong && (
                      <span className="absolute left-0 top-0 whitespace-nowrap">
                        mist<span className="dare-slip">ka</span>e.
                      </span>
                    )}
                  </span>
                ) : (
                  word
                )
                return (
                  <span key={i}>
                    {reduce ? text : <Word p={p} i={i}>{text}</Word>}{' '}
                  </span>
                )
              })}
            </span>
          </h2>
          <motion.div className="dare-end" style={reduce ? undefined : { opacity: end, y: endY }}>
            <SiteLink
              href="/typing-test"
              className="inline-flex h-[64px] shrink-0 items-center whitespace-nowrap rounded-[10px] bg-white px-10 text-[18px] font-semibold text-[#0b1533] transition-opacity hover:opacity-90"
            >
              Prove me wrong
            </SiteLink>
            <p className="max-w-[24em] text-balance text-[18px] font-medium leading-snug text-white sm:text-[20px]">
              I’ll count every slip, even the ones you fix so fast you forget them.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
