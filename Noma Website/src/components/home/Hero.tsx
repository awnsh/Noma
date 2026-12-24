import { useRef } from 'react'
import TruePress from '../ui/TruePress'
import WaitlistForm from '../ui/WaitlistForm'
import { useHeaderBand } from '../../lib/heroTheme'
import Scene from './Scene'

/**
 * Only the keyboard: whole, upright, turning in the sky. The words keep to the
 * open side of it. The picture scrolls with the page: moving it by script made
 * it trail the finger on phones.
 */
export default function Hero() {
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')

  return (
    <section ref={ref} id="top" className="band-sky hero relative isolate overflow-hidden">
      <div className="hero-scene absolute -z-10">
        <Scene
          name="spin"
          priority
          alt="Concept picture: the whole graphite Noma keyboard, standing on end at an angle and turning slowly in the sky above a sea of clouds at sunrise."
        />
      </div>
      <div className="hero-words px-4 sm:px-8 lg:px-12">
        <h1 className="hero-title font-wide font-semibold tracking-[-0.045em] text-ink">
          The keyboard that types what you meant.
        </h1>
        <div className="hero-ask">
          <p className="text-balance text-[18px] font-medium leading-snug text-ink lg:text-[20px]">
            <span className="inline-block"><TruePress text="True Press ignores the keys you brush by accident." /></span> <span className="inline-block">Made for people who type all day.</span>
          </p>
          <div className="hero-form">
            <WaitlistForm />
          </div>
        </div>
      </div>
    </section>
  )
}
