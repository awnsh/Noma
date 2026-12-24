import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'
import { useHeaderBand } from '../../lib/heroTheme'
import Board from './Board'
import { FixedLine, Line } from './Typed'
import { useTyped } from './useTyped'
import TruePress from '../ui/TruePress'
import { BODY, H2, WRAP } from './styles'

const SHOWS: readonly { keys: string; line: string; meant?: string; title: string; body: string }[] = [
  {
    keys: 'rghbn',
    line: 'Nobody thought it would hang here.',
    title: 'Brushes don’t count',
    body: 'Clip a key by mistake and nothing happens.',
  },
  {
    keys: 'qazpws',
    line: 'Quick pizza, then we sign the papers.',
    title: 'Light presses do',
    body: 'Keys you barely touch still get typed.',
  },
  {
    keys: '',
    // the fingers hit the key next door; `meant` is what is there after the space
    line: 'Runnimg late, savr me a seat.',
    meant: 'Running late, save me a seat.',
    title: 'Two at once gets sorted',
    body: 'Land on two keys and it types the one that fits.',
  },
  {
    keys: 'qwertyuiopasdfghjklzxcvbnm',
    line: 'Sent the last chapter. Taking a few quiet weeks.',
    title: 'It gets better with use',
    body: 'True Press keeps learning your hands in small steps.',
  },
]

/** What the visitor types while the board is on screen. It stays in this component and is never kept or sent. */
function useOwnTyping(on: boolean) {
  const [text, setText] = useState('')
  const [down, setDown] = useState('')
  useEffect(() => {
    if (!on) return
    let t = 0
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (e.ctrlKey || e.metaKey || e.altKey || el?.closest('input, textarea, select, [contenteditable]')) return
      if (e.key === 'Backspace') return setText((s) => s.slice(0, -1))
      if (e.key.length !== 1) return
      if (e.key === ' ') {
        // space still scrolls the page and presses buttons until there is something to put a space in
        if (!text || el?.closest('button, a')) return
        e.preventDefault()
      }
      setText((s) => (s + e.key).slice(-44))
      setDown(e.key.toLowerCase())
      window.clearTimeout(t)
      t = window.setTimeout(() => setDown(''), 160)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(t)
    }
  }, [on, text])
  return { text, down, clear: () => setText('') }
}

/** The product at work: a line gets typed, the keys go down, slips are put right at the space, and the keys that needed it change and stay changed. */
export default function Learns() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')
  const inView = useInView(ref, { amount: 0.45 })
  const [at, setAt] = useState(0)
  // they play through once; choosing one by hand stops there
  const [auto, setAuto] = useState(true)
  const own = useOwnTyping(inView)
  const show = SHOWS[at]
  const [typed, setN] = useTyped(show.line, inView && !reduce && !own.text)
  const n = reduce ? show.line.length : typed
  const done = n >= show.line.length

  useEffect(() => {
    if (!done || !auto || reduce || !inView || own.text || at === SHOWS.length - 1) return
    const t = window.setTimeout(() => {
      setN(0)
      setAt(at + 1)
    }, 2400)
    return () => window.clearTimeout(t)
  }, [done, auto, reduce, inView, own.text, at, setN])

  const soFar = show.line.slice(0, n).toLowerCase()
  const tuned =
    SHOWS.slice(0, at).map((s) => s.keys).join('') +
    (done ? show.keys : [...show.keys].filter((k) => soFar.includes(k)).join(''))
  const pressed = own.text ? own.down : done ? '' : soFar.slice(-1).trim()

  return (
    <section ref={ref} id="how" className="band-sky relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-20 sm:pt-24">
      <div aria-hidden className="wall absolute inset-0 -z-10" />
      <div className={WRAP}>
        <h2 className={H2}>True Press</h2>
        <p className={`${BODY} mt-3 !text-ink sm:text-[18px]`}>
          <TruePress text="True Press feels how far every key goes down, so only the keys you meant get typed." />
        </p>
        <p className="show-line mt-6 sm:mt-8 font-wide font-medium text-ink">
          {own.text ? (
            <span aria-hidden>
              {own.text}
              <span className="caret" />
            </span>
          ) : show.meant ? (
            <FixedLine hit={show.line} meant={show.meant} n={n} caret={!reduce} />
          ) : (
            <Line text={show.line} n={n} caret={!reduce} />
          )}
        </p>
        <p className="mt-3 hidden text-[17px] text-muted lg:block">Go ahead, type something.</p>
      </div>
      <div
        role="img"
        aria-label="Concept render of the graphite Noma keyboard. Letters turn navy where a key now answers sooner, and light where it waits for a firmer press."
        className="show-board my-auto py-8"
      >
        <Board finish="dark" tuned={tuned} lit={pressed} />
      </div>
      <div className="grid border-t border-edge lg:grid-cols-4">
        {SHOWS.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-pressed={i === at}
            onClick={() => {
              own.clear()
              setAuto(false)
              setN(0)
              setAt(i)
            }}
            className={`show-tab relative flex flex-col items-start px-4 py-4 text-left sm:px-8 lg:py-7 xl:px-12 ${i ? 'border-t border-edge lg:border-l lg:border-t-0' : ''}`}
          >
            <span
              aria-hidden
              className="show-bar"
              style={{ transform: `scaleX(${i === at ? n / s.line.length : 0})` }}
            />
            <span className="block text-[18px] font-semibold text-ink lg:text-[19px]">{s.title}</span>
            <span className={`mt-1 text-pretty text-[16px] leading-relaxed text-muted lg:block ${i === at ? 'block' : 'hidden'}`}>
              <TruePress text={s.body} />
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
