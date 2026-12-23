import Hero from '../components/home/Hero'
import OneKey from '../components/home/OneKey'
import TenKeys from '../components/home/TenKeys'
import Autocorrect from '../components/home/Autocorrect'
import Corner from '../components/home/Corner'
import Finishes from '../components/home/Finishes'
import Faq from '../components/home/Faq'
import Join from '../components/home/Join'
import { useReadyPictures } from '../components/home/useReadyPictures'

/**
 * 2026-12-23: the page sells one thing, the line. Every key types at a line,
 * and on Noma the line moves to suit the person pressing. First only the
 * keyboard, turning in the sky; then on one key you can press, and
 * across ten. Then autocorrect, shown fixing a sentence. The
 * corner, the finishes and the questions follow. Pictures are concept renders; the keycap lettering is the real font.
 *
 * Kept off the page: how mistake-fixing works, specs, prices, dates,
 * competitors, any investor badge, any claim about customers or results.
 */
export default function Home() {
  useReadyPictures()
  return (
    <div className="band-dark overflow-x-clip">
      <Hero />
      <OneKey />
      <TenKeys />
      <Autocorrect />
      <Corner />
      <Finishes />
      <Faq />
      <Join />
      <p className="mx-auto max-w-[70ch] px-4 py-10 text-center text-[13px] leading-relaxed text-faint">
        The pictures and messages here are made up to show the concept. The moving lines and corrected letters show how the adjusting and autocorrect are meant to work.
        Noma is a prototype in development, and features may change.
      </p>
    </div>
  )
}
