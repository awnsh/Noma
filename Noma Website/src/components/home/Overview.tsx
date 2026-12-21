import KeyOutcomes from './KeyOutcomes'
import Reveal from '../ui/Reveal'

/**
 * The closing section (2026-11-12, second version): what all of it adds up
 * to. The payoff, shown on the renders (KeyOutcomes: a missed key caught
 * and a brushed key ignored), then the product in four lines and the
 * one-line teaser. Replaced a numbered beauty shot of the whole board.
 */

const POINTS = [
  { title: 'Nothing to learn', body: 'You type the way you always have. The keyboard does the adjusting.' },
  { title: 'Nothing to set up', body: 'No depths to pick, no profiles to build, no app to install.' },
  { title: 'Works with any computer', body: 'It learns on the keyboard, so it comes with you.' },
  { title: 'Yours, and private', body: 'What you type stays with you. No account, no subscription.' },
]

export default function Overview() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-32">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="label-xs text-accent">What you notice</p>
          <h2 className="font-wide mx-auto mt-4 max-w-[16ch] text-balance text-[clamp(1.9rem,5vw,3.75rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
            Less Backspace. More getting it down.
          </h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-pretty text-[clamp(1rem,1.3vw,1.15rem)] leading-relaxed text-muted">
            Every small mistake breaks your train of thought. Noma goes after the two that aren’t really yours: the
            letter that didn’t register, and the one you never meant to press.
          </p>
        </Reveal>

        <Reveal className="mt-10 sm:mt-20">
          <KeyOutcomes />
        </Reveal>

        <Reveal className="mt-14 border-t border-line pt-8 sm:mt-28 sm:pt-10">
          <ul className="grid grid-cols-2 gap-x-5 gap-y-6 sm:gap-x-8 lg:grid-cols-4">
            {POINTS.map((p) => (
              <li key={p.title}>
                <p className="text-[15px] font-semibold text-ink">{p.title}</p>
                <p className="mt-1 text-pretty text-[14px] leading-relaxed text-muted">{p.body}</p>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center sm:mt-20">
          <span className="label-xs text-accent">Coming next</span>
          <span className="text-[clamp(1.1rem,2vw,1.4rem)] font-medium text-ink">It’s learning when you type too hard.</span>
        </Reveal>
      </div>
    </section>
  )
}
