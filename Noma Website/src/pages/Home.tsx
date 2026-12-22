import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import Explainer from '../components/home/Explainer'
import Overview from '../components/home/Overview'
import WhyItTunes from '../components/home/WhyItTunes'
import TalkKey from '../components/home/TalkKey'
import Stage from '../components/home/Stage'
import { preloadStage } from '../components/home/stageImages'
import TypeWord from '../components/home/TypeWord'
import Reveal from '../components/ui/Reveal'
import WaitlistForm from '../components/ui/WaitlistForm'
import SiteLink from '../components/layout/SiteLink'
import { BUILD_LINKS } from '../data/config'
import { setHeaderTheme } from '../lib/heroTheme'

/**
 * 2026-12-21: the product is a slim 65% keyboard whose keys adjust to the
 * person typing. The copy says what that does for them, never the feature's
 * name. (Before this, the switchable tactile/linear board.)
 *
 *   Hero       the claim, the waitlist, the board from above in either
 *              color (the light board turns the hero and header light)
 *   Explainer  soft presses count, stray touches don't, it keeps fitting
 *   Overview   the two mistakes it goes after, shown on a key
 *   WhyItTunes how it differs, the sensor, the design, who it's for, and
 *              what's still being tested before it's claimed
 *   TalkKey    the navy key: hold it to talk, using the person's own dictation
 *   Waitlist   signup + built in public
 *
 * Kept off the page: how mistake-fixing works, specs, prices, dates,
 * competitors, any investor badge. Renders are labelled as concepts.
 */

const EASE = [0.25, 1, 0.5, 1] as const

function HeroIn({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

const BOARDS = [
  {
    id: 'graphite',
    label: 'Graphite',
    dot: '#2b2c2f',
    render: 'navy-top',
    alt: 'Concept render of the Noma keyboard from above: graphite case with an aluminum edge, 67 charcoal keys with printed legends, black glass with a thin line of light set in the cut top right corner, the Noma mark engraved beside it, and one navy key with a voice wave symbol below.',
  },
  {
    id: 'aluminum',
    label: 'Aluminum',
    dot: '#c9ccd1',
    render: 'navy-light-top',
    alt: 'Concept render of the Noma keyboard from above: matte aluminum case, 67 white keys with printed legends, black glass with a thin line of light set in the cut top right corner, the Noma mark engraved beside it, and one navy key with a voice wave symbol below.',
  },
] as const

export default function Home() {
  const reduce = useReducedMotion()
  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  // the product eases back as you scroll on into the explainer
  const scale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 0.9])
  const fade = useTransform(scrollYProgress, [0.4, 1], [1, reduce ? 1 : 0.2])

  const [color, setColor] = useState<(typeof BOARDS)[number]['id']>('graphite')
  const board = BOARDS.find((b) => b.id === color) ?? BOARDS[0]
  const light = color === 'aluminum'

  // the header matches the hero for as long as the hero is behind it
  useEffect(() => {
    if (!light) return
    const sync = () => {
      const bottom = heroRef.current?.getBoundingClientRect().bottom ?? 0
      setHeaderTheme(bottom > 40 ? 'light' : 'dark') // about the middle of the header
    }
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    return () => {
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', sync)
      setHeaderTheme('dark')
    }
  }, [light])

  return (
    <div className="band-dark">
      {/* HERO */}
      <section id="top" ref={heroRef} className={`relative ${light ? 'band-light' : 'band-dark'}`}>
        <div className="mx-auto max-w-[76rem] px-4 pt-28 sm:px-8 sm:pt-36">
          <div className="mx-auto max-w-4xl text-center">
            <HeroIn>
              <h1 className="font-wide mx-auto max-w-[18ch] text-balance text-[clamp(2.6rem,7vw,5.5rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-ink">
                However you{' '}
                <span className="whitespace-nowrap">
                  <TypeWord />,
                </span>{' '}
                every letter lands.
              </h1>
            </HeroIn>
            <HeroIn delay={0.1}>
              <p className="mx-auto mt-6 max-w-[44ch] text-pretty text-[clamp(1.05rem,1.5vw,1.25rem)] leading-relaxed text-muted">
                Noma learns how you press each key, then adjusts that key to match.{' '}
                <span className="text-ink">Soft presses count. Accidental ones don’t.</span> You just type.
              </p>
            </HeroIn>
            <HeroIn delay={0.18} className="mt-8 flex justify-center">
              <WaitlistForm center />
            </HeroIn>
          </div>

          {/* never under 720px wide: narrower screens crop the left, keeping the cut corner and navy key in view */}
          <HeroIn delay={0.3} className="-ml-4 -mr-2 mt-10 sm:-ml-8 sm:mt-16 md:-mx-6">
            <motion.div className="flex justify-end overflow-hidden" style={{ scale, opacity: fade }}>
              <Stage name={board.render} fade={false} priority className="min-w-[720px] shrink-0" alt={board.alt} />
            </motion.div>
          </HeroIn>

          <div className="flex flex-col gap-3 pb-8 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div role="group" aria-label="Board color" className="flex gap-2">
              {BOARDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={b.id === color}
                  onClick={() => setColor(b.id)}
                  onPointerEnter={() => preloadStage(b.render)}
                  onFocus={() => preloadStage(b.render)}
                  className={`inline-flex h-11 items-center gap-2.5 rounded-full border pl-2.5 pr-4 text-[15px] text-ink transition-colors ${
                    b.id === color ? 'border-ink' : 'border-transparent hover:border-edge'
                  }`}
                >
                  <span aria-hidden className="h-6 w-6 rounded-full border border-edge" style={{ background: b.dot }} />
                  {b.label}
                </button>
              ))}
            </div>
            <p className="text-[13px] text-muted">Concept render.</p>
          </div>
        </div>
      </section>

      {/* WHY IT'S DIFFERENT */}
      <Explainer />

      {/* IN ONE LOOK: the closing summary of what it is */}
      <Overview />

      {/* WHY IT TUNES ITSELF: what self-adjusting actuation is for, and who */}
      <WhyItTunes />

      {/* THE NAVY KEY: hold it to talk, below the tuning on purpose */}
      <TalkKey />

      {/* WAITLIST + BUILD */}
      <section id="waitlist" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-8 sm:py-36">
          <Reveal>
            <h2 className="font-wide mx-auto max-w-[13ch] text-balance text-[clamp(2.6rem,6.5vw,5rem)] font-semibold leading-[0.96] tracking-[-0.05em] text-ink">
              Be one of the first to type on it.
            </h2>
            <p className="mx-auto mt-5 max-w-[40ch] text-pretty text-[17px] leading-relaxed text-muted">
              Join the waitlist for build updates and a first look when it’s ready.
            </p>
            <div className="mt-8 flex justify-center">
              <WaitlistForm center />
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div id="build" className="mx-auto mt-20 max-w-2xl scroll-mt-24 border-t border-line pt-10">
              <p className="label-xs text-faint">Built in public</p>
              <p className="mx-auto mt-3 max-w-[44ch] text-pretty text-[17px] leading-relaxed text-muted">
                Noma is designed by one person, in the open. Every test and every wrong turn gets shared as it happens.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {BUILD_LINKS.map((l) =>
                  l.href ? (
                    <a
                      key={l.label}
                      href={l.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-10 items-center rounded-full border border-ink px-5 text-[15px] font-medium text-ink transition-colors hover:bg-ink hover:text-paper"
                    >
                      {l.label}
                    </a>
                  ) : (
                    <span
                      key={l.label}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-5 text-[15px] text-faint"
                    >
                      {l.label}
                      <span className="text-[11px] uppercase tracking-[0.08em]">soon</span>
                    </span>
                  ),
                )}
              </div>
              <SiteLink
                href="/contact"
                className="mt-6 inline-block text-[15px] text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
              >
                Say hello
              </SiteLink>
            </div>
          </Reveal>
        </div>
        <p className="mx-auto max-w-6xl px-4 pb-10 text-center text-[13px] text-faint sm:px-8">
          Product images are concept renders. Drawings and numbers show how the adjusting is meant to work; they are not
          measurements or specifications. Noma is a prototype in development, and features may change.
        </p>
      </section>
    </div>
  )
}
