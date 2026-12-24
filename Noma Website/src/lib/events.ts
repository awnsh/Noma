import type { KeyboardId } from '../data/typingTest'
import { attributionFields } from './attribution'
import type { Counts, TypistType } from './typingMistakes'

/**
 * Counts a visit, a beta download or an email signup (2026-11-03), tagged
 * with the page and the ad's campaign tags from lib/attribution.ts, so the
 * audience landing pages can be compared on what people actually do.
 *
 * worker/index.ts receives these but keeps only the typing test's (below):
 * signups are already in Formspree.
 *
 * sendBeacon, because a download click hands the tab to GitHub's file
 * straight away and a normal fetch could be cut off. Never throws, never
 * blocks: counting is not worth breaking a download over.
 */
export type SiteEvent = 'visit' | 'download' | 'signup'

export function trackEvent(event: SiteEvent, pathname: string, detail = '') {
  send({ event, detail, ...attributionFields(pathname) })
}

/**
 * The typing test, added up across everyone (read with `npm run stats`).
 * Totals only: never the text, the key presses, the ad tags, or anything
 * about the person. The privacy policy lists these fields; keep them in step.
 */
export type TypingTestEvent =
  | { event: 'test_started' }
  | { event: 'result_shared' }
  | ({
      event: 'test_finished'
      typist_type: TypistType | 'not-enough'
      keyboard: KeyboardId
      letters: number
      wpm: number
    } & Counts)

export function trackTypingTest(event: TypingTestEvent) {
  send(event)
}

function send(fields: object) {
  try {
    const body = JSON.stringify(fields)
    const blob = new Blob([body], { type: 'application/json' })
    if (navigator.sendBeacon?.('/api/event', blob)) return
    void fetch('/api/event', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(
      () => {},
    )
  } catch {
    // counting is best-effort
  }
}
