import { useRef } from 'react'
import WaitlistForm from '../ui/WaitlistForm'
import { useHeaderBand } from '../../lib/heroTheme'
import Scene from './Scene'
import { H2, WRAP } from './styles'

/** The same sky, with the keyboard far off in it. */
export default function Join() {
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')
  return (
    <section ref={ref} id="waitlist" className="band-sky join relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Scene name="away" alt="" />
      </div>
      <div className={`${WRAP} pt-20 sm:pt-24`}>
        <h2 className={H2}>Hear when it’s ready.</h2>
        <div className="mt-7">
          <WaitlistForm />
        </div>
      </div>
    </section>
  )
}
