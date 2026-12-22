import { useEffect, useState } from 'react'
import SiteLink from './SiteLink'
import Logo from './Logo'
import { useHeaderTheme } from '../../lib/heroTheme'

const links = [{ label: 'How it works', href: '#how' }]

/**
 * Plain top bar: logo, one link, the waitlist button. Gains a hairline once
 * scrolled. Dark, except over the hero while the Aluminum board is showing.
 */
export default function Navigation() {
  const [scrolled, setScrolled] = useState(false)
  const theme = useHeaderTheme()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`${theme === 'light' ? 'band-light' : 'band-dark'} fixed inset-x-0 top-0 z-50 border-b ${
        scrolled ? 'border-line' : 'border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-[72px] max-w-[76rem] items-center justify-between gap-3 px-4 sm:px-8">
        <SiteLink href="#top" className="text-ink">
          <Logo mark={false} />
        </SiteLink>

        <div className="flex items-center gap-3 sm:gap-7">
          <ul className="hidden items-center gap-8 min-[360px]:flex">
            {links.map((link) => (
              <li key={link.href}>
                <SiteLink href={link.href} className="whitespace-nowrap text-[15px] text-muted transition-colors hover:text-ink">
                  {link.label}
                </SiteLink>
              </li>
            ))}
          </ul>
          <SiteLink
            href="#waitlist"
            className="inline-flex h-11 items-center whitespace-nowrap rounded-full border border-edge px-[18px] text-[15px] font-semibold text-ink transition-colors hover:border-ink"
          >
            Join waitlist
          </SiteLink>
        </div>
      </nav>
    </header>
  )
}
