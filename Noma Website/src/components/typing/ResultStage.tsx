import { useEffect, useState } from 'react'
import { KEYBOARDS, KIND_LABELS, SHARE_LINK, TYPES } from '../../data/typingTest'
import { KINDS, type Result, type TypistType } from '../../lib/typingMistakes'
import { drawResultPicture } from '../../lib/typingPicture'
import { hoursAYear, mistakesLine, per100, WORKDAYS, type SavedResult } from '../../lib/typingResults'
import TruePress from '../ui/TruePress'
import WaitlistForm from '../ui/WaitlistForm'
import { H2, H3 } from '../home/styles'
import { NOTE, PRIMARY, SECONDARY, TEXT_LINK } from './styles'

const share = (count: number, total: number) => (total ? Math.round((100 * count) / total) : 0)

export function Bars({ result }: { result: Result }) {
  const most = Math.max(1, ...KINDS.map((k) => result.counts[k]))
  return (
    <ul className="mt-6 space-y-5">
      {KINDS.map((k) => (
        <li key={k}>
          <div className="flex items-baseline justify-between gap-4 text-ink">
            <p className="text-[17px] font-semibold">
              {KIND_LABELS[k].name} <span className="block text-[15px] font-normal text-muted sm:ml-1 sm:inline">{KIND_LABELS[k].meaning}</span>
            </p>
            <p className="tnum shrink-0 text-[17px] font-semibold">
              {result.counts[k]} <span className="ml-1 font-normal text-muted">{share(result.counts[k], result.total)}%</span>
            </p>
          </div>
          <div aria-hidden className="mt-2 h-2.5 bg-[rgb(15_26_51/0.1)]">
            <div className="h-full bg-navy" style={{ width: `${(100 * result.counts[k]) / most}%` }} />
          </div>
          {k === 'extra' && result.clipped > 0 && (
            <p className="mt-2 text-[15px] text-muted">
              {result.clipped === 1 ? '1 looks like a clipped key' : `${result.clipped} look like clipped keys`}: the one next door, pressed at almost the same moment.
            </p>
          )}
          {k === 'wrong' && result.nextDoor > 0 && (
            <p className="mt-2 text-[15px] text-muted">
              {result.nextDoor} {result.nextDoor === 1 ? 'was' : 'were'} right next to the key you wanted.
            </p>
          )}
        </li>
      ))}
    </ul>
  )
}

const HOURS_A_DAY = [1, 2, 4, 6]

/** The time lost to fixing: measured in the test, then stretched over a year of the typing they say they do. */
function Hours({ fixMs, elapsedMs }: { fixMs: number; elapsedMs: number }) {
  const [perDay, setPerDay] = useState(2)
  const hours = hoursAYear(fixMs, elapsedMs, perDay)
  const small = hours < 1
  const amount = small ? Math.max(1, Math.round(hours * 60)) : Math.round(hours)
  const days = Math.round(hours / 8)
  const seconds = Math.max(1, Math.round(fixMs / 1000))
  return (
    <section className="mt-12">
      <h2 className={H3}>Time you lose fixing mistakes</h2>
      <p aria-live="polite" className="mt-4 text-ink">
        <span className="tnum font-wide text-[clamp(3rem,6.4vw,6rem)] font-semibold leading-none tracking-[-0.04em] text-navy">{amount}</span>{' '}
        <span className="ml-1.5 font-wide text-[clamp(1.3rem,2.2vw,2.1rem)] font-semibold tracking-[-0.02em]">
          {small ? (amount === 1 ? 'minute' : 'minutes') : amount === 1 ? 'hour' : 'hours'} a year
        </span>
        {days >= 2 && <span className="mt-3 block text-[17px]">That’s about {days} full workdays of going back.</span>}
      </p>
      <fieldset className="mt-6">
        <legend className="text-[17px] text-ink">How many hours do you type on a workday?</legend>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {HOURS_A_DAY.map((h) => (
            <label
              key={h}
              className="tnum inline-flex min-h-[46px] min-w-[58px] cursor-pointer items-center justify-center rounded-[10px] border border-edge bg-raised px-4 text-[15px] font-semibold text-ink hover:border-ink has-checked:border-navy has-checked:bg-navy has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy"
            >
              <input type="radio" name="hours-a-day" checked={perDay === h} onChange={() => setPerDay(h)} className="sr-only" />
              {h}
              <span className="sr-only">{h === 1 ? ' hour' : ' hours'}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className={`mt-4 max-w-[36em] ${NOTE}`}>
        You spent {seconds} of {Math.round(elapsedMs / 1000)} seconds fixing mistakes in this test. The year is an estimate: all your typing going like this, {WORKDAYS} workdays.
      </p>
    </section>
  )
}

function Share({ result, type, onShared }: { result: Result; type: TypistType; onShared: () => void }) {
  const [picture, setPicture] = useState<File | null>(null)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')

  // Drawn ahead of time: the share menu only opens straight after a click.
  useEffect(() => {
    let stale = false
    void drawResultPicture(result, type).then((file) => {
      if (!stale) setPicture(file)
    })
    return () => {
      stale = true
    }
  }, [result, type])

  const text = `I’m ${TYPES[type].name}. What kind of typist are you?`

  const onShare = async () => {
    if (!navigator.share) return setOpen(true)
    const plain: ShareData = { title: 'Noma typing test', text, url: SHARE_LINK }
    const full: ShareData = picture ? { ...plain, files: [picture] } : plain
    try {
      await navigator.share(navigator.canShare?.(full) ? full : plain)
      onShared()
    } catch (e) {
      // closing the menu is not a failure
      if (!(e instanceof DOMException && e.name === 'AbortError')) setOpen(true)
    }
  }

  const onDownload = () => {
    if (!picture) return setNote('The picture couldn’t be made in this browser.')
    const url = URL.createObjectURL(picture)
    const a = document.createElement('a')
    a.href = url
    a.download = picture.name
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 10000)
    setNote('Picture downloaded.')
    onShared()
  }

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_LINK)
      setNote('Link copied.')
      onShared()
    } catch {
      setNote(`Copy this link: ${SHARE_LINK}`)
    }
  }

  return (
    <>
      {open ? (
        <>
          <button type="button" autoFocus onClick={onDownload} className={PRIMARY}>
            Download picture
          </button>
          <button type="button" onClick={onCopy} className={SECONDARY}>
            Copy link
          </button>
        </>
      ) : (
        <button type="button" onClick={onShare} className={PRIMARY}>
          Share my result
        </button>
      )}
      <p role="status" className={note ? 'w-full break-words text-[15px] text-muted' : 'sr-only'}>
        {note}
      </p>
    </>
  )
}

function Compare({ before, now, onClear }: { before: SavedResult; now: SavedResult; onClear: () => void }) {
  const name = (r: SavedResult) => KEYBOARDS.find((k) => k.id === r.keyboard)?.label ?? 'Keyboard'
  const sum = (r: SavedResult) => KINDS.reduce((n, k) => n + r.counts[k], 0)
  const same = before.keyboard === now.keyboard
  const most = Math.max(0.1, ...KINDS.flatMap((k) => [per100(before.counts[k], before.letters), per100(now.counts[k], now.letters)]))
  const cell = (r: SavedResult, count: number, tone: string, bar = true) => {
    const n = per100(count, r.letters)
    return (
      <td className="py-3 pl-4 align-top">
        <span className="tnum text-[17px] font-semibold text-ink">{n.toFixed(1)}</span>
        {bar && (
          <span aria-hidden className="mt-1.5 block h-2">
            <span className={`block h-full ${tone}`} style={{ width: `${(100 * n) / most}%` }} />
          </span>
        )}
      </td>
    )
  }
  return (
    <section className="mt-16 max-w-[760px]">
      <h2 className={H3}>Side by side</h2>
      <p className={`mt-2 ${NOTE}`}>Mistakes per 100 letters.</p>
      <table className="mt-5 w-full table-fixed text-left">
        <thead>
          <tr className="border-b border-line align-bottom text-[15px] font-semibold text-ink">
            <th scope="col" className="w-[26%] pb-3">
              <span className="sr-only">Kind of mistake</span>
            </th>
            <th scope="col" className="pb-3 pl-4">{name(before)}{same && ', first'}</th>
            <th scope="col" className="pb-3 pl-4">{name(now)}{same && ', second'}</th>
          </tr>
        </thead>
        <tbody>
          {KINDS.map((k) => (
            <tr key={k} className="border-b border-line">
              <th scope="row" className="py-3 align-top text-[15px] font-medium text-ink">{KIND_LABELS[k].name}</th>
              {cell(before, before.counts[k], 'bg-edge')}
              {cell(now, now.counts[k], 'bg-navy')}
            </tr>
          ))}
          <tr>
            <th scope="row" className="py-3 text-[15px] font-medium text-ink">All</th>
            {cell(before, sum(before), '', false)}
            {cell(now, sum(now), '', false)}
          </tr>
        </tbody>
      </table>
      <p className={`mt-3 ${NOTE}`}>One minute each is a rough guide. A few rounds on each keyboard will tell you more.</p>
      <button type="button" onClick={onClear} className={`mt-4 ${TEXT_LINK}`}>
        Clear my results
      </button>
    </section>
  )
}

export default function ResultStage({
  result,
  type,
  now,
  before,
  perHour,
  elapsedMs,
  hasSaved,
  onShared,
  onAnother,
  onClear,
}: {
  result: Result
  type: TypistType
  now: SavedResult
  before: SavedResult | null
  /** Mistakes in an hour of typing like this. */
  perHour: number
  elapsedMs: number
  hasSaved: boolean
  onShared: () => void
  onAnother: () => void
  onClear: () => void
}) {
  return (
    <div>
      <p className="text-[17px] font-medium text-muted">You are</p>
      <h1 tabIndex={-1} data-focus className="tt-type font-wide mt-2 font-semibold tracking-[-0.045em] text-ink outline-none">
        {TYPES[type].name}
      </h1>
      <p className="mt-5 text-balance text-[clamp(1.2rem,1.7vw,1.6rem)] font-medium leading-snug text-ink">{TYPES[type].line}</p>

      {result.fixMs > 0 && <Hours fixMs={result.fixMs} elapsedMs={elapsedMs} />}

      <div className="mt-12 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section>
          <h2 className={H3}>{mistakesLine(result)}</h2>
          {type !== 'clean-one' && (
            <p className="mt-2 text-[17px] text-ink">Keep that up for an hour and it’s about {Math.round(perHour / 10) * 10}.</p>
          )}
          {result.total > 0 && <Bars result={result} />}
        </section>
        <div>
          <dl className="flex gap-10">
            {[
              { term: 'Speed', value: result.wpm, unit: 'words a minute' },
              { term: 'Accuracy', value: `${Math.round(result.accuracy)}%`, unit: 'counting the ones you fixed' },
            ].map((s) => (
              <div key={s.term}>
                <dt className="text-[15px] text-muted">{s.term}</dt>
                <dd className="mt-1 text-ink">
                  <span className="tnum text-[1.6rem] font-semibold leading-none">{s.value}</span>
                  <span className="mt-1.5 block text-[13px] leading-snug text-muted">{s.unit}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-9 flex flex-wrap gap-3">
            <Share result={result} type={type} onShared={onShared} />
            <button type="button" onClick={onAnother} className={SECONDARY}>
              Try another keyboard
            </button>
          </div>
          {hasSaved && !before && (
            <button type="button" onClick={onClear} className={`mt-5 ${TEXT_LINK}`}>
              Clear my results
            </button>
          )}
        </div>
      </div>

      {before && <Compare before={before} now={now} onClear={onClear} />}

      <section className="mt-20">
        <h2 className={`${H2} max-w-[17em]`}><TruePress text="I’m building a keyboard with True Press, so only the keys you meant get typed. Want to know when it’s ready?" /></h2>
        <p className="mt-5 max-w-[36em] text-pretty text-[18px] leading-snug text-ink">
          Its keys are designed to learn how you press, so a brushed key can be ignored, and autocorrect is built in. It’s a prototype today.
        </p>
        <div className="mt-7">
          <WaitlistForm extra={{ typist_type: TYPES[type].name, keyboard: KEYBOARDS.find((k) => k.id === now.keyboard)?.label ?? '' }} />
        </div>
      </section>
    </div>
  )
}
