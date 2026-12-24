import { useState } from 'react'
import { useMotionValueEvent, useScroll } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import SiteLink from './SiteLink'
import Logo from './Logo'
import TruePress from '../ui/TruePress'
import { useHeaderTheme } from '../../lib/heroTheme'

const links = [
  { label: 'True Press', href: '#how', always: true },
  { label: 'Details', href: '#features' },
  { label: 'Finishes', href: '#finishes' },
  // on phones it is in the footer: there is no room for it here, and the test needs a keyboard
  { label: 'Typing test', href: '/typing-test' },
]

/**
 * Plain top bar: logo, the page’s main stops, the waitlist button. Clear over
 * the first screen's top; after that it steps aside while you scroll down
 * and comes back, solid, when you scroll up.
 */
export default function Navigation() {
  const [scrolled, setScrolled] = useState(false)
  const [away, setAway] = useState(false)
  const theme = useHeaderTheme()
  const { pathname } = useLocation()
  const home = pathname === '/'
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (y) => {
    const before = scrollY.getPrevious() ?? 0
    // on the home page it stays clear until it has stepped aside, so it never flashes solid on the way
    setScrolled(y > (home ? 120 : 8))
    if (Math.abs(y - before) > 2) setAway(home && y > 72 && y > before)
  })
  const clear = (home || pathname === '/typing-test') && !scrolled

  return (
    <header
      className={`${clear ? 'band-sky !bg-transparent' : `band-${theme}`} fixed inset-x-0 top-0 z-50 border-b transition-transform duration-300 focus-within:translate-y-0 motion-reduce:transition-none ${
        scrolled ? 'border-line' : 'border-transparent'
      } ${away ? '-translate-y-full' : ''}`}
    >
      <nav className="mx-auto flex h-[72px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
        <SiteLink href="#top" className="text-ink">
          <Logo mark={false} />
        </SiteLink>

        <div className="flex items-center gap-3 sm:gap-7">
          <ul className="hidden items-center gap-8 min-[360px]:flex">
            {links.map((link) => (
              <li key={link.href} className={link.always ? '' : 'hidden md:block'}>
                <SiteLink href={link.href} className="whitespace-nowrap text-[15px] font-medium text-ink underline-offset-4 hover:underline">
                  <TruePress text={link.label} />
                </SiteLink>
              </li>
            ))}
          </ul>
          <SiteLink
            href="#waitlist"
            className="inline-flex h-11 items-center whitespace-nowrap rounded-[10px] bg-[var(--cta,var(--color-navy))] px-[18px] text-[15px] font-semibold text-[var(--cta-ink,#fff)] transition-opacity hover:opacity-90"
          >
            Join waitlist
          </SiteLink>
        </div>
      </nav>
    </header>
  )
}
