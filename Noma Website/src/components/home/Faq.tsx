import { useRef } from 'react'
import SiteLink from '../layout/SiteLink'
import TruePress from '../ui/TruePress'
import { BUILD_LINKS } from '../../data/config'
import { useHeaderBand } from '../../lib/heroTheme'
import { BODY, H2, WRAP } from './styles'

const QA = [
  { q: 'Who is it for?', a: 'Anyone who types at a desk for a good part of the day: work, school, emails, messages. You don’t need to know anything about keyboards.' },
  { q: 'What is True Press?', a: 'It’s how Noma works out which key you meant. A sensor under each key feels how far it goes down, so a brush and a real press don’t look the same.' },
  { q: 'Can’t an app do this?', a: 'Not this part. An app only sees the letter that came out. True Press feels every key that moved, so it can tell a brush from a press before anything is typed.' },
  { q: 'How does it know how I type?', a: 'A small magnet moves with every key and a sensor reads it all the way down. An ordinary switch only knows pressed or not pressed.' },
  { q: 'Do I need to install anything?', a: 'No. Connect it and type the way you always have. The adjusting happens on the keyboard itself, so it comes with you to any computer.' },
  { q: 'Will it feel strange at first?', a: 'It starts out like a normal keyboard and changes in small steps. There’s no test to take and there are no settings to pick.' },
  { q: 'Can I turn True Press off?', a: 'Yes. Noma then types like a normal keyboard.' },
  { q: 'What does it connect to?', a: 'Any computer, wirelessly or with a cable at the back. Tap the navy key twice to switch between two of them.' },
  { q: 'Why not buy a cheaper one?', a: 'If you only type now and then, a cheaper one is fine. If you type all day, it’s the part of your desk you touch the most. Noma is designed to fit you better over time and to be repaired, not thrown away.' },
  { q: 'What if a part wears out?', a: 'Undo the screws and swap it. The switches, keycaps and battery all come out, with nothing to solder.' },
  { q: 'Where does what I type go?', a: 'Nowhere but your computer. There’s no account and no subscription.' },
  { q: 'Is it a real product yet?', a: 'It’s a prototype in development. The pictures here are concept renders, and features may change before it’s finished. True Press is still being built and tested.' },
  { q: 'Does autocorrect catch every mistake?', a: 'No. It’s there for clear slips. Press backspace to undo a change, or turn it off. It hasn’t been measured on real people yet.' },
]

/** Plain questions and answers, all open, plus who makes it. */
export default function Faq() {
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')
  const links = BUILD_LINKS.filter((l) => l.href)
  return (
    <section ref={ref} className="band-sky">
      <div className={`${WRAP} py-24 sm:py-36`}>
      <h2 className={H2}>Questions</h2>
      <dl className="mt-10 grid gap-x-16 gap-y-10 sm:mt-14 md:grid-cols-2 lg:gap-x-28 lg:gap-y-14">
        {QA.map((x) => (
          <div key={x.q}>
            <dt className="text-[19px] font-semibold text-ink"><TruePress text={x.q} /></dt>
            <dd className={`${BODY} mt-2 max-w-[56ch]`}><TruePress text={x.a} /></dd>
          </div>
        ))}
      </dl>
      <p id="build" className={`${BODY} mt-14 max-w-[62ch] scroll-mt-24 sm:mt-20`}>
        Noma is designed by one person, who shares the build as it goes.{' '}
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="mr-4 text-ink underline decoration-edge underline-offset-4 hover:decoration-ink">
            {l.label}
          </a>
        ))}
        <SiteLink href="/contact" className="text-ink underline decoration-edge underline-offset-4 hover:decoration-ink">
          Ask something else
        </SiteLink>
      </p>
      </div>
    </section>
  )
}
