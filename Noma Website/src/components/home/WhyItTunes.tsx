import Reveal from '../ui/Reveal'
import Stage from './Stage'

/**
 * 2026-12-17: now "Why one keyboard". Leads with the two-keyboard problem
 * (magnetic boards are almost all linear, so people keep a tactile board
 * for typing), then the tuning. Before that:
 * "Why it tunes itself" (2026-11-13): answers what self-adjusting
 * actuation is actually for, after the Overview has shown the two
 * outcomes. Three reasons a learned setting beats a manual one, who it
 * helps most, and the honest note that the share of mistakes it can fix
 * is being measured in public before any number gets claimed.
 */

const REASONS = [
  {
    n: '01',
    title: 'Put the second keyboard away',
    body: 'Magnetic keyboards are fast for games, but almost all of them are linear, and long typing on them can feel mushy and invite stray presses. So people keep a tactile board beside them. Noma is both.',
  },
  {
    n: '02',
    title: 'A bump you feel on the key',
    body: 'Not a buzz in the case. In tactile mode each key pushes back the moment it registers, so your finger knows it landed and can stop pressing.',
  },
  {
    n: '03',
    title: 'No numbers to guess',
    body: 'Magnetic keyboards already let you set every key by hand. Almost nobody does, because there’s no way to know the right depth for your pinky. Noma works it out from how you type.',
  },
]

const FOR = [
  { title: 'Gamers who work', body: 'Linear for the match, tactile for the essay after.' },
  { title: 'Writers and coders', body: 'A bump on every key through long days of typing.' },
  { title: 'Shared desks', body: 'One person likes tactile, one likes linear. One key.' },
  { title: 'The undecided', body: 'Not sure which you like? Try both on the same board.' },
]

export default function WhyItTunes() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-32">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="label-xs text-accent">Why one keyboard</p>
          <h2 className="font-wide mx-auto mt-4 max-w-[18ch] text-balance text-[clamp(1.9rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
            Most people pick one feel. Most people need two.
          </h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-pretty text-[clamp(1rem,1.3vw,1.15rem)] leading-relaxed text-muted">
            Games want a fast, smooth press. Long typing wants a bump. Noma gives you both, then tunes every key to
            your hands.
          </p>
        </Reveal>

        <Reveal className="-mx-4 mt-10 sm:-mx-8 sm:mt-16">
          <Stage
            name="feel-curve"
            alt="Concept render: from a keycap, a glowing orange line rises to a bump, dips and climbs gently, showing how a tactile key pushes back. A plain grey rod below rises steadily with no bump, showing linear."
          />
          <p className="mt-1 text-center text-[13px] text-faint">
            How hard a key pushes back as you press it. <span className="text-accent">Orange: tactile, with the bump.</span>{' '}
            Grey: linear.
          </p>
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
            Does the bump feel like a real tactile switch? That’s the first test.
          </p>
          <p className="mx-auto mt-3 max-w-[48ch] text-pretty text-[15px] leading-relaxed text-muted">
            The switchable feel is a working idea, not a finished product. It gets tested against real tactile switches
            in blind trials, and how many mistakes the tuning fixes gets measured on real typing. Both results get
            shared, whatever they are.
          </p>
        </Reveal>
      </div>
    </section>
  )
}
