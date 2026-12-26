import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ResultStage, { Bars } from '../components/typing/ResultStage'
import TypeStage from '../components/typing/TypeStage'
import { FIELD, NOTE, PRIMARY, SECONDARY, TEXT_LINK } from '../components/typing/styles'
import WaitlistForm from '../components/ui/WaitlistForm'
import { H2, H3, WRAP } from '../components/home/styles'
import { PASSAGES } from '../data/typingPassages'
import { KEYBOARDS, SHARE_LINK, TYPING_TEST_PAGE, type KeyboardId } from '../data/typingTest'
import { trackTypingTest } from '../lib/events'
import { useHeaderBand } from '../lib/heroTheme'
import type { Result, TypingRun } from '../lib/typingMistakes'
import { clearResults, mistakesLine, readResults, saveResult, type SavedResult } from '../lib/typingResults'

type Stage =
  | { name: 'start' }
  | { name: 'type'; keyboard: KeyboardId; attempt: number }
  | { name: 'result'; keyboard: KeyboardId; result: Result; run: TypingRun; elapsedMs: number }

/** Any passage but the last one, so a second round is never a memory test. */
const pick = (last: number) => {
  const n = Math.floor(Math.random() * (last < 0 ? PASSAGES.length : PASSAGES.length - 1))
  return last >= 0 && n >= last ? n + 1 : n
}

/** For phones: sends the page to a computer. */
function SendLink() {
  const [note, setNote] = useState('')
  const onClick = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: 'Noma typing test', url: SHARE_LINK })
      await navigator.clipboard.writeText(SHARE_LINK)
      setNote('Link copied.')
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setNote(`Copy this link: ${SHARE_LINK}`)
    }
  }
  return (
    <>
      <button type="button" onClick={onClick} className={`${PRIMARY} mt-7`}>
        Send the link to my computer
      </button>
      <p role="status" className={note ? 'mt-3 break-words text-[15px] text-muted' : 'sr-only'}>
        {note}
      </p>
    </>
  )
}

/** Lab runs only: every key press with its timing, saved to a file on this computer and nowhere else. */
function downloadLabFile(stage: Extract<Stage, { name: 'result' }>, tester: string, board: string) {
  const { run, result, keyboard, elapsedMs } = stage
  const zero = run.presses[0]?.down ?? 0
  const round = (t: number) => Math.round((t - zero) * 100) / 100
  const file = {
    tester,
    keyboard_name: board,
    keyboard_kind: keyboard,
    recorded_at: new Date().toISOString(),
    elapsed_ms: Math.round(elapsedMs),
    passage: run.target,
    typed: run.typed,
    result: { ...result, mistakes: result.mistakes.map((m) => ({ ...m, presses: m.presses.map((p) => p.id) })) },
    presses: run.presses.map((p) => ({ ...p, down: round(p.down), up: p.up === null ? null : round(p.up) })),
    deletes: run.deletes.map((d) => ({ ...d, down: round(d.down), up: d.up === null ? null : round(d.up) })),
  }
  const safe = (s: string) => s.trim().replace(/[^\w-]+/g, '-') || 'unknown'
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `noma-lab-${safe(tester)}-${safe(board)}-${Date.now()}.json`
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}

/**
 * The typing test: a minute of typing, then what kind of mistakes you make,
 * counting the ones you fixed (lib/typingMistakes.ts). What is typed stays in
 * the browser; lib/events.ts sends only the totals. `?lab=1` is for tests in
 * person: it can save the key timing to a file, and sends and shares nothing.
 */
export default function TypingTest() {
  const section = useRef<HTMLElement>(null)
  useHeaderBand(section, 'sky')
  const lab = useSearchParams()[0].get('lab') === '1'
  const [stage, setStage] = useState<Stage>({ name: 'start' })
  const [saved, setSaved] = useState<{ now: SavedResult; before: SavedResult | null } | null>(null)
  const [hasSaved, setHasSaved] = useState(false)
  const [anyway, setAnyway] = useState(false)
  const [passage, setPassage] = useState(0)
  const [tester, setTester] = useState('')
  const [board, setBoard] = useState('')
  const last = useRef(-1)
  const changed = useRef(false)
  const shared = useRef(false)
  const attempt = useRef(0)

  useEffect(() => {
    const before = document.title
    document.title = TYPING_TEST_PAGE.title
    return () => {
      document.title = before === TYPING_TEST_PAGE.title ? 'Noma' : before
    }
  }, [])

  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo(0, 0)
    section.current?.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true })
    if (stage.name !== 'result') return
    // Fingers are still going when time runs out: don't let them press a button.
    const swallow = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') e.preventDefault()
    }
    window.addEventListener('keydown', swallow, true)
    const t = window.setTimeout(() => window.removeEventListener('keydown', swallow, true), 900)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', swallow, true)
    }
  }, [stage])

  const begin = useCallback((keyboard: KeyboardId) => {
    last.current = pick(last.current)
    setPassage(last.current)
    shared.current = false
    setStage({ name: 'type', keyboard, attempt: ++attempt.current })
  }, [])

  const keyboard = stage.name === 'start' ? null : stage.keyboard
  const restart = useCallback(() => keyboard && begin(keyboard), [keyboard, begin])
  const onStart = useCallback(() => {
    if (!lab) trackTypingTest({ event: 'test_started' })
  }, [lab])

  const onFinish = useCallback(
    (run: TypingRun, elapsedMs: number) => {
      if (!keyboard) return
      const result = run.result(elapsedMs)
      if (!lab) {
        trackTypingTest({
          event: 'test_finished',
          typist_type: result.type ?? 'not-enough',
          keyboard,
          ...result.counts,
          letters: result.letters,
          wpm: result.wpm,
        })
        if (result.type) {
          const past = readResults()
          const prev = past.at(-1)
          const round = !prev ? 1 : prev.round + (changed.current || prev.keyboard !== keyboard ? 1 : 0)
          changed.current = false
          const now: SavedResult = { round, keyboard, type: result.type, counts: result.counts, letters: result.letters, wpm: result.wpm }
          saveResult(now)
          setHasSaved(readResults().length > 0)
          setSaved({ now, before: past.findLast((r) => r.round !== round) ?? null })
        }
      }
      setStage({ name: 'result', keyboard, result, run, elapsedMs })
    },
    [keyboard, lab],
  )

  const onShared = () => {
    if (shared.current) return
    shared.current = true
    trackTypingTest({ event: 'result_shared' })
  }

  const another = () => {
    changed.current = true
    setStage({ name: 'start' })
  }

  const clear = () => {
    clearResults()
    setHasSaved(false)
    setSaved((s) => s && { ...s, before: null })
  }

  return (
    <section ref={section} className="band-sky tt relative isolate">
      <picture aria-hidden className="tt-clouds">
        <source media="(max-width: 599px)" srcSet="/media/noma-clouds-tall.webp" />
        <img src="/media/noma-clouds-wide.webp" width={1920} height={1018} alt="" draggable={false} />
      </picture>
      <div className={WRAP}>
        {stage.name === 'start' && (
          <div className={anyway || lab ? '' : 'tt-gate'}>
            <h1 tabIndex={-1} data-focus className="tt-title font-wide font-semibold tracking-[-0.045em] text-ink outline-none">
              What kind of typist are you?
            </h1>

            <div className="tt-start">
              <p className="mt-6 max-w-[34em] text-balance text-[18px] font-medium leading-snug text-ink lg:text-[20px]">
                Can you type for 60 seconds without a mistake? Every slip counts, even the ones you fix without noticing.
              </p>
              {lab && (
                <div className="mt-9 max-w-[620px]">
                  <p className="border-l-2 border-navy pl-4 text-[15px] leading-relaxed text-ink">
                    Lab mode. Your key presses and their timing will be saved in a file on this computer when the download button is pressed. Nothing is uploaded.
                  </p>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <label className="text-[15px] font-medium text-ink">
                      Tester number
                      <input value={tester} onChange={(e) => setTester(e.target.value)} inputMode="numeric" autoComplete="off" className={FIELD} />
                    </label>
                    <label className="text-[15px] font-medium text-ink">
                      Keyboard name
                      <input value={board} onChange={(e) => setBoard(e.target.value)} autoComplete="off" className={FIELD} />
                    </label>
                  </div>
                </div>
              )}
              <fieldset className="mt-10">
                <legend className={H3}>What are you typing on?</legend>
                <div className="mt-5 flex max-w-[620px] flex-col gap-3 sm:grid sm:grid-cols-2">
                  {KEYBOARDS.map((k) => (
                    <button key={k.id} type="button" onClick={() => begin(k.id)} className={`${SECONDARY} !min-h-[60px] !justify-start text-left`}>
                      {k.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <p className="mt-6 text-[15px] text-muted">What you type stays in your browser.</p>
            </div>

            <div className="tt-phone">
              <p className="mt-6 text-balance text-[18px] font-medium leading-snug text-ink">
                Can you type for 60 seconds without a mistake? Every slip counts, even the ones you fix without noticing.
              </p>
              <p className="mt-6 text-balance text-[20px] font-semibold leading-snug text-ink">This one needs a real keyboard.</p>
              <SendLink />
              <div className="mt-14">
                <h2 className={H3}>I’m building a keyboard that types what you meant. Want to know when it’s ready?</h2>
                <div className="mt-5">
                  <WaitlistForm />
                </div>
              </div>
              <button type="button" onClick={() => setAnyway(true)} className={`mt-10 min-h-11 ${TEXT_LINK}`}>
                I have a keyboard connected
              </button>
            </div>
          </div>
        )}

        {stage.name === 'type' && (
          <>
            <h1 className="sr-only">Typing test</h1>
            <TypeStage key={stage.attempt} passage={PASSAGES[passage]} onStart={onStart} onFinish={onFinish} onRestart={restart} />
          </>
        )}

        {stage.name === 'result' && !lab && !stage.result.type && (
          <div>
            <h1 tabIndex={-1} data-focus className={`${H2} outline-none`}>
              There isn’t enough to go on yet.
            </h1>
            <p className="mt-5 max-w-[34em] text-[18px] leading-snug text-ink">One more round should do it. Type the way you normally would.</p>
            <button type="button" onClick={restart} className={`${PRIMARY} mt-8`}>
              Try another round
            </button>
          </div>
        )}

        {stage.name === 'result' && !lab && stage.result.type && saved && (
          <ResultStage
            result={stage.result}
            type={stage.result.type}
            now={saved.now}
            before={saved.before}
            perHour={(stage.result.total * 3_600_000) / stage.elapsedMs}
            elapsedMs={stage.elapsedMs}
            hasSaved={hasSaved}
            onShared={onShared}
            onAnother={another}
            onClear={clear}
          />
        )}

        {stage.name === 'result' && lab && (
          <div className="max-w-[760px]">
            <h1 tabIndex={-1} data-focus className={`${H2} outline-none`}>
              {mistakesLine(stage.result)}
            </h1>
            <p className={`mt-3 ${NOTE}`}>
              Tester {tester || 'not set'}, {board || 'keyboard not named'}. {stage.result.wpm} words a minute, {stage.result.accuracy.toFixed(1)}% accuracy, {stage.result.letters} letters.
            </p>
            <Bars result={stage.result} />
            <p className={`mt-8 ${NOTE}`}>The file holds the passage, what was typed, and every key press with its timing. It is saved on this computer and never uploaded.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => downloadLabFile(stage, tester, board)} className={PRIMARY}>
                Download key timing
              </button>
              <button type="button" onClick={restart} className={SECONDARY}>
                Another round
              </button>
              <button type="button" onClick={another} className={SECONDARY}>
                Change tester or keyboard
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
