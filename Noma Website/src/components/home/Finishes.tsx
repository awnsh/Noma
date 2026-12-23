import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useHeaderBand } from '../../lib/heroTheme'
import Board from './Board'
import { H2, WRAP } from './styles'

/** Back in the morning light: scrolling draws the aluminum board across the graphite one. */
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
        <h2 className={H2}>Graphite or aluminum.</h2>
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
