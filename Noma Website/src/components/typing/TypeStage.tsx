import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { TEST_SECONDS } from '../../data/typingTest'
import { TypingRun, type View } from '../../lib/typingMistakes'
import { SECONDARY } from './styles'

const TEST_MS = TEST_SECONDS * 1000

// Chrome and Edge can say which key prints which letter; others work it out from the typing.
type LayoutSource = { keyboard?: { getLayoutMap?: () => Promise<ReadonlyMap<string, string>> } }
let layout: Map<string, string> | undefined
async function learnLayout() {
  try {
    const map = await (navigator as LayoutSource).keyboard?.getLayoutMap?.()
    if (map) layout = new Map([[' ', 'Space'], ...[...map].map(([code, key]) => [key, code] as [string, string])])
  } catch {
    // not allowed here: the counter copes without it
  }
}

interface Token {
  text: string
  at: number
}

/**
 * One word or space. `marks` has a character per letter (right, wrong or still
 * ahead) and `strays` the letters that don't belong, so a key press redraws
 * only the word it landed in.
 */
const Word = memo(function Word({ text, at, marks, strays }: Token & { marks: string; strays: string }) {
  const stray = new Map(strays ? strays.split('\n').map((s) => [Number(s.slice(0, s.indexOf(':'))), s.slice(s.indexOf(':') + 1)]) : [])
  return (
    <span className={text === ' ' ? undefined : 'whitespace-nowrap'}>
      {[...text].map((letter, i) => (
        <span key={i} data-letter className={`tt-letter ${marks[i] === 'r' ? 'text-ink' : marks[i] === 'w' ? 'tt-wrong' : 'tt-ahead'}`}>
          {letter}
          {stray.has(at + i) && <span className="tt-stray">{stray.get(at + i)}</span>}
        </span>
      ))}
    </span>
  )
})

/** The passage, coloured as it is typed. Nothing in it ever moves: stray letters float above where they landed. */
function Passage({ tokens, view }: { tokens: Token[]; view: View }) {
  return tokens.map(({ text, at }) => {
    let marks = ''
    const strays: string[] = []
    for (let i = at; i < at + text.length; i++) {
      marks += i < view.next ? view.letters[i][0] : '.'
      const extra = view.extras.get(i)
      if (extra) strays.push(`${i}:${extra.slice(-6).replaceAll(' ', '\u2423')}`)
    }
    return <Word key={at} text={text} at={at} marks={marks} strays={strays.join('\n')} />
  })
}

export default function TypeStage({
  passage,
  onStart,
  onFinish,
  onRestart,
}: {
  passage: string
  onStart: () => void
  onFinish: (run: TypingRun, elapsedMs: number) => void
  onRestart: () => void
}) {
  const [run] = useState(() => new TypingRun(passage, layout))
  const [view, setView] = useState(() => run.view())
  const [typed, setTyped] = useState('')
  const [left, setLeft] = useState(TEST_SECONDS)
  const [focused, setFocused] = useState(true)
  const startedAt = useRef<number | null>(null)
  const over = useRef(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const caret = useRef<HTMLSpanElement>(null)
  const tokens = useMemo(() => [...passage.matchAll(/\S+|\s/g)].map((m) => ({ text: m[0], at: m.index })), [passage])
  const live = typed !== '' || left < TEST_SECONDS

  const finish = useCallback(
    (elapsed: number) => {
      if (over.current) return
      over.current = true
      onFinish(run, elapsed)
    },
    [run, onFinish],
  )

  useEffect(() => {
    void learnLayout()
    field.current?.focus({ preventScroll: true })
    const onEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onRestart()
    }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [onRestart])

  useEffect(() => {
    const t = window.setInterval(() => {
      if (startedAt.current === null) return
      const elapsed = performance.now() - startedAt.current
      setLeft(Math.max(0, Math.ceil((TEST_MS - elapsed) / 1000)))
      if (elapsed >= TEST_MS) finish(TEST_MS)
    }, 100)
    return () => window.clearInterval(t)
  }, [finish])

  // Glide the caret to the next letter, and the text up a line once the second line is done.
  const next = view.next
  const place = useCallback(() => {
    const el = box.current
    const bar = caret.current
    if (!el || !bar) return
    const letters = el.querySelectorAll<HTMLElement>('[data-letter]')
    const at = letters[Math.min(next, letters.length - 1)]
    if (!at) return
    const line = parseFloat(getComputedStyle(el).lineHeight)
    const row = Math.floor((at.offsetTop + at.offsetHeight / 2) / line)
    bar.style.transform = `translate(${at.offsetLeft + (next >= letters.length ? at.offsetWidth : 0)}px, ${row * line}px)`
    el.style.transform = `translateY(${-Math.max(0, row - 1) * line}px)`
  }, [next])
  useLayoutEffect(place, [place])
  useEffect(() => {
    if (!box.current) return
    const watch = new ResizeObserver(place)
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [place])

  // The caret holds still while keys are coming and breathes when they stop.
  useEffect(() => {
    const bar = caret.current
    if (!bar || startedAt.current === null) return
    bar.dataset.busy = ''
    const t = window.setTimeout(() => delete bar.dataset.busy, 500)
    return () => window.clearTimeout(t)
  }, [typed])

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // the same clock as performance.now(), read when the key went down rather than when this runs
    const now = e.timeStamp
    if (e.key === 'Backspace') {
      e.preventDefault()
      run.backspace(e.ctrlKey || e.altKey || e.metaKey, now, e.repeat)
    } else {
      const altGr = e.getModifierState('AltGraph')
      if (e.key.length !== 1 || e.metaKey || ((e.ctrlKey || e.altKey) && !altGr)) return
      e.preventDefault()
      if (e.repeat || over.current) return
      if (startedAt.current === null) {
        startedAt.current = now
        onStart()
      } else if (now - startedAt.current > TEST_MS) return finish(TEST_MS)
      run.press(e.key, e.code, now)
    }
    const seen = run.view()
    setView(seen)
    setTyped(run.typed)
    if (seen.done && startedAt.current !== null) finish(now - startedAt.current)
  }

  const block = (e: { preventDefault: () => void }) => e.preventDefault()

  return (
    <div className={live ? 'tt-live' : undefined}>
      <div className="flex items-center justify-between gap-4">
        <p role="timer" aria-label="Time left" className="tnum font-wide text-[clamp(2rem,3.6vw,3.5rem)] font-semibold leading-none tracking-[-0.03em] text-ink">
          {left}
          <span className="ml-1 text-[0.45em] tracking-normal text-muted">s</span>
        </p>
        <button type="button" onClick={onRestart} className={`${SECONDARY} tt-aside`}>
          Restart <span className="ml-2 hidden font-normal text-muted sm:inline">Esc</span>
        </button>
      </div>

      <div className={`tt-window relative mt-8 ${focused ? '' : 'tt-idle'}`}>
        <div aria-hidden className="tt-passage font-medium">
          <div ref={box} className="tt-text">
            <Passage tokens={tokens} view={view} />
            <span ref={caret} className="tt-caret" />
          </div>
        </div>
        <p id="tt-passage" className="sr-only">
          {passage}
        </p>
        <textarea
          ref={field}
          aria-label="Type the passage here. The timer starts on your first key. Escape restarts."
          aria-describedby="tt-passage"
          value={typed}
          onChange={() => {}}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => run.release(e.code, e.timeStamp)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPaste={block}
          onDrop={block}
          onCut={block}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          data-gramm="false"
          className="absolute inset-0 h-full w-full cursor-text resize-none opacity-0"
        />
      </div>
      <p className="mt-6 min-h-[1.6em] text-[15px] text-muted">
        {typed === '' && view.next === 0 && left === TEST_SECONDS
          ? focused ? 'Start typing when you’re ready.' : 'Click the text to start.'
          : focused ? '' : 'The clock is still running. Click the text to keep typing.'}
      </p>
    </div>
  )
}
