import SiteLink from '../layout/SiteLink'
import { H2, WRAP } from './styles'

/** An invitation to the typing test, straight after the page has shown slips being made and fixed. */
export default function TryTest() {
  return (
    <section className="band-dark try-test">
      <div className={`${WRAP} flex flex-col gap-8 py-16 sm:py-20 lg:flex-row lg:items-end lg:justify-between`}>
        <div>
          <h2 className={H2}>How many typos do you fix without noticing?</h2>
          <p className="mt-4 text-pretty text-[18px] leading-snug text-ink lg:text-[20px]">
            Take a free typing test to find out. It takes 60 seconds, and you don’t need to sign up.
          </p>
        </div>
        <SiteLink
          href="/typing-test"
          className="inline-flex h-[50px] shrink-0 items-center self-start whitespace-nowrap rounded-[10px] bg-white px-7 text-[15px] font-semibold text-[#1d3366] transition-opacity hover:opacity-90 lg:self-auto"
        >
          Take the free typing test
        </SiteLink>
      </div>
    </section>
  )
}
