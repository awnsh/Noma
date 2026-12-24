import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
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

/** The passage, coloured as it is typed. Stray letters show where they landed. */
function Passage({ target, view }: { target: string; view: View }) {
  const parts: ReactNode[] = []
  let from = 0
  const flush = (to: number) => {
    if (to > from) {
      const right = view.letters[from] === 'right'
      parts.push(
        <span key={from} className={right ? 'text-ink' : 'tt-wrong'}>
          {target.slice(from, to)}
        </span>,
      )
    }
    from = to
  }
  for (let i = 0; i <= view.next; i++) {
    const extra = view.extras.get(i)
    if (extra !== undefined || i === view.next || view.letters[i] !== view.letters[from]) flush(i)
    if (extra !== undefined) {
      parts.push(
        <span key={`x${i}`} className="tt-wrong">
          {extra.replaceAll(' ', '\u2423')}
        </span>,
      )
    }
  }
  return (
    <>
      {parts}
      <span className="caret tt-caret" data-caret />
      <span className="tt-ahead">{target.slice(view.next)}</span>
    </>
  )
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

  // Keep the line being typed second from the top.
  useLayoutEffect(() => {
    const caret = box.current?.querySelector<HTMLElement>('[data-caret]')
    if (!box.current || !caret) return
    const line = parseFloat(getComputedStyle(box.current).lineHeight)
    box.current.scrollTop = Math.max(0, Math.floor(caret.offsetTop / line) - 1) * line
  }, [view])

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
    const next = run.view()
    setView(next)
    setTyped(run.typed)
    if (next.done && startedAt.current !== null) finish(now - startedAt.current)
  }

  const block = (e: { preventDefault: () => void }) => e.preventDefault()
  const passageText = useMemo(() => <Passage target={passage} view={view} />, [passage, view])

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <p role="timer" aria-label="Time left" className="tnum font-wide text-[clamp(2rem,3.6vw,3.5rem)] font-semibold leading-none tracking-[-0.03em] text-ink">
          {left}
          <span className="ml-1 text-[0.45em] tracking-normal text-muted">s</span>
        </p>
        <button type="button" onClick={onRestart} className={SECONDARY}>
          Restart <span className="ml-2 hidden font-normal text-muted sm:inline">Esc</span>
        </button>
      </div>

      <div className={`tt-window relative mt-8 ${focused ? '' : 'tt-idle'}`}>
        <div ref={box} aria-hidden className="tt-passage font-medium">
          {passageText}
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
