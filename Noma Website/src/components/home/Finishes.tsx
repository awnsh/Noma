import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useHeaderBand } from '../../lib/heroTheme'
import Board from './Board'
import { BODY, H2, WRAP } from './styles'

/** Why it is worth paying for: what it is made of, and that it can be repaired. Back in the morning light, scrolling draws the aluminum board across the graphite one. */
export default function Finishes() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')
  const board = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: board, offset: ['start 0.75', 'end 0.55'] })
  const clipPath = useTransform(scrollYProgress, (v) => `inset(-12% -5% -30% ${105 - v * 110}%)`)
  return (
    <section ref={ref} id="finishes" className="band-sky relative isolate overflow-hidden py-24 sm:py-32">
      <div aria-hidden className="wall absolute inset-0 -z-10" />
      <div className={WRAP}>
        <h2 className={H2}>Built to keep.</h2>
        <p className={`${BODY} mt-5 max-w-[52ch] !text-ink sm:text-[18px]`}>
          The body is machined aluminum, in graphite or silver, held together with screws. The switches, keycaps and battery come out, so one worn part doesn’t mean a new keyboard.
        </p>
      </div>
      <div
        ref={board}
        role="img"
        aria-label="Concept render of the Noma keyboard from above in both finishes: graphite with charcoal keys, and matte aluminum with white keys. Each has one navy key."
        className="finish-board relative mt-12 sm:mt-16"
      >
        <div className="absolute inset-0">
          <Board finish="dark" />
        </div>
        <motion.div className="absolute inset-0" style={{ clipPath: reduce ? 'inset(-12% -5% -30% 50%)' : clipPath }}>
          <Board finish="light" />
        </motion.div>
      </div>
    </section>
  )
}
