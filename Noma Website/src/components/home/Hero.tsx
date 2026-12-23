import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import WaitlistForm from '../ui/WaitlistForm'
import { useHeaderBand } from '../../lib/heroTheme'
import Scene from './Scene'

/** Only the keyboard: whole, upright, turning in the sky. The words keep to the open side of it. */
export default function Hero() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')

  // leaving the hero, the sky moves slower than the words
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const sink = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])

  return (
    <section ref={ref} id="top" className="band-sky hero relative isolate overflow-hidden">
      <motion.div style={{ y: reduce ? 0 : sink }} className="hero-scene absolute -z-10">
        <Scene
          name="spin"
          priority
          alt="Concept picture: the whole graphite Noma keyboard, standing on end at an angle and turning slowly in the sky above a sea of clouds at sunrise."
        />
      </motion.div>
      <div className="hero-words px-4 sm:px-8 lg:px-12">
        <h1 className="hero-title font-wide font-semibold tracking-[-0.045em] text-ink">
          The keyboard that learns your hands.
        </h1>
        <div className="hero-ask">
          <p className="text-balance text-[18px] font-medium leading-snug text-ink lg:text-[20px]">
            Every key adjusts to the way you press it.
          </p>
          <div className="hero-form">
            <WaitlistForm />
          </div>
        </div>
      </div>
    </section>
  )
}
