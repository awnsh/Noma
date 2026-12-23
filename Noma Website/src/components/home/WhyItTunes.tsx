import Reveal from '../ui/Reveal'
import Stage, { Legend } from './Stage'

/**
 * "Why it's different" (2026-12-21). Other magnetic keyboards can be set key
 * by key too, but the owner has to do it; Noma does it for them. That is the
 * difference, so it leads. Then the sensor that makes it possible, the
 * design, who it's for, and the honest note that the share of mistakes it
 * fixes gets measured in public before any number is claimed.
 */

const REASONS = [
  {
    n: '01',
    title: 'It does the settings for you',
    body: 'Some keyboards let you set how far each key travels before it types. You open an app and guess, dozens of times. Noma works it out as you go.',
  },
  {
    n: '02',
    title: 'It fits you, not the average',
    body: 'Most keyboards ask for the same press everywhere. But you don’t hit A the way you hit the space bar, and nobody else hits it quite like you.',
  },
  {
    n: '03',
    title: 'It’s yours, and it stays yours',
    body: 'What it learns lives in the keyboard. Move to a new computer and it already knows your hands.',
  },
]

const DESIGN = [
  { n: 1, title: 'The slash', body: 'Slide a finger along it for volume. Its light shows the battery.' },
  { n: 2, title: 'The mark', body: 'Engraved into the metal, not printed on it.' },
  { n: 3, title: 'The navy key', body: 'Hold it to talk, with any voice dictation tool. Tap it twice to switch computers.' },
]

const FOR = [
  { title: 'Long days at a desk', body: 'Emails, docs and messages, with fewer fixes along the way.' },
  { title: 'Writers and students', body: 'Stay on the sentence, not on the last typo.' },
  { title: 'Light typists', body: 'You shouldn’t have to press harder to be heard.' },
  { title: 'Laptop converts', body: 'Slim and low, with real mechanical keys underneath.' },
]

export default function WhyItTunes() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-32">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="label-xs text-accent">Why it’s different</p>
          <h2 className="font-wide mx-auto mt-4 max-w-[18ch] text-balance text-[clamp(1.9rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
            You’ve been adjusting to your keyboard. Switch places.
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-8 sm:mt-20 md:grid-cols-3 md:gap-10">
          {REASONS.map((r, i) => (
            <Reveal key={r.n} delay={i * 0.06} className="border-t border-line pt-6">
              <p className="tnum label-xs text-accent">{r.n}</p>
              <h3 className="font-wide mt-3 text-[18px] font-semibold tracking-[-0.02em] text-ink sm:text-[20px]">
                {r.title}
              </h3>
              <p className="mt-2 text-pretty text-[14px] leading-relaxed text-muted sm:text-[15px]">{r.body}</p>
            </Reveal>
          ))}
        </div>

        <Reveal className="-mx-4 mt-14 sm:mx-0 sm:mt-24">
          <Stage
            name="jade-switches"
            fade={false}
            alt="Concept render, close-up of the Noma keyboard with three keycaps lifted off, showing low magnetic switches with pale jade housings and white stems."
          />
          <p className="mx-auto mt-2 max-w-[52ch] text-pretty px-4 text-center text-[15px] leading-relaxed text-muted">
            <span className="text-ink">How it knows.</span> A small magnet moves with every key and a sensor reads it all
            the way down. An ordinary switch only knows pressed or not pressed.
          </p>
        </Reveal>

        <Reveal className="mt-14 border-t border-line pt-14 sm:mt-28 sm:pt-20">
          <h2 className="font-wide mx-auto max-w-[18ch] text-balance text-center text-[clamp(1.7rem,4vw,3rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-ink">
            One corner does the work.
          </h2>
          <Stage
            name="navy-corner"
            fade={false}
            className="mx-auto mt-6 max-w-4xl"
            alt="Concept render, close-up of the cut corner of the graphite Noma keyboard: a strip of black glass with a thin line of light, the engraved Noma mark, and the navy key with its voice wave symbol."
            markers={[
              { n: 1, x: 88.3, y: 21 },
              { n: 2, x: 76.6, y: 27 },
              { n: 3, x: 90.6, y: 62 },
            ]}
          />
          <Legend items={DESIGN} className="mx-auto mt-10 grid max-w-4xl gap-x-8 gap-y-6 sm:grid-cols-3" />
        </Reveal>

        <Reveal className="mt-14 border-t border-line pt-8 sm:mt-28 sm:pt-10">
          <p className="label-xs text-faint">Made for</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-6 sm:gap-x-8 lg:grid-cols-4">
            {FOR.map((p) => (
              <li key={p.title}>
                <p className="text-[15px] font-semibold text-ink">{p.title}</p>
                <p className="mt-1 text-pretty text-[14px] leading-relaxed text-muted">{p.body}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="mx-auto mt-12 max-w-2xl text-center sm:mt-20">
          <p className="text-pretty text-[clamp(1.05rem,1.6vw,1.25rem)] font-medium leading-snug text-ink">
            How many mistakes will it catch? We’re finding out.
          </p>
          <p className="mx-auto mt-3 max-w-[48ch] text-pretty text-[15px] leading-relaxed text-muted">
            It gets measured on real people typing, and the result gets shared, whatever it is. Until then, you won’t
            see a number here.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
