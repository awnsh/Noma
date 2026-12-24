import { useCallback, useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from 'framer-motion'
import { useHeaderBand } from '../../lib/heroTheme'
import TruePress from '../ui/TruePress'
import { BODY, H2 } from './styles'

/**
 * One key from the side, with the line it types at. The picture is a concept
 * render cut into its moving parts (site-scenes/mechanism/cut.py): cap and stem
 * sink, the magnet closes on the sensor, the spring folds. All sizes are
 * shares of that picture.
 */
const REST = 49.8 // the cap's lower edge with nothing on it, % of the height
const TRAVEL = 6.21 // how far it can sink
const START = 0.62 // where the line sits before Noma has met you

// light presses until the line has come up to them, then heavy ones until it has gone back down
const DEMO = [0.48, 0.48, 0.48, 0.48, 0.48, 0.48, 0.96, 0.96, 0.96, 0.96, 0.96, 0.96]

const HINT = 'Tap the key lightly a few times, then hold it.'

/** What the last press did, in a line under the letters. */
const NOTES = {
  miss: 'Too light to type, so the line moves up.',
  light: 'Now a light tap is enough.',
  firm: 'Pressed all the way, so the line moves down.',
}

export default function OneKey() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  useHeaderBand(ref, 'sky')
  const inView = useInView(ref, { amount: 0.5 })
  const p = useMotionValue(0)
  const line = useMotionValue(START)
  const peak = useRef(0)
  const hit = useRef(false)
  const held = useRef(false)
  const count = useRef(0)
  const byHand = useRef(false)
  const [typed, setTyped] = useState<{ id: number; ok: boolean }[]>([])
  const [over, setOver] = useState(false)
  const [own, setOwn] = useState(0)
  const [note, setNote] = useState<keyof typeof NOTES>()

  const add = useCallback((ok: boolean) => {
    count.current += 1
    const id = count.current
    setTyped((t) => [...t.slice(-6), { id, ok }])
  }, [])

  useMotionValueEvent(p, 'change', (v) => {
    peak.current = Math.max(peak.current, v)
    if (!hit.current && held.current && v >= line.get()) {
      hit.current = true
      setOver(true)
      add(true)
      // a small tick in the hand, on phones that can
      if (byHand.current) navigator.vibrate?.(8)
    }
  })

  const down = useCallback(() => {
    held.current = true
    hit.current = false
    peak.current = 0
  }, [])

  /** The key comes back up, and the line takes one small step toward where this press got to. */
  const up = useCallback(() => {
    if (!held.current) return
    held.current = false
    if (!hit.current) add(false)
    setNote(!hit.current ? 'miss' : peak.current < 0.7 ? 'light' : 'firm')
    setOver(false)
    const now = line.get()
    const want = Math.min(0.8, Math.max(0.2, peak.current * 0.72))
    animate(line, now + (want - now) * 0.4, { duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] })
    animate(p, 0, { duration: 0.26, ease: [0.2, 0.7, 0.3, 1] })
  }, [add, line, p])

  // the demonstration, until someone presses the key themselves
  useEffect(() => {
    if (!inView || reduce) return
    let alive = true
    let i = 0
    const timers: number[] = []
    const wait = (ms: number) => new Promise<void>((r) => timers.push(window.setTimeout(r, ms)))
    const run = async () => {
      await wait(own ? 7000 : 900)
      while (alive) {
        const to = DEMO[i % DEMO.length]
        byHand.current = false
        down()
        await animate(p, to, { duration: 0.17 + to * 0.1, ease: [0.3, 0, 0.3, 1] })
        if (!alive) return
        await wait(110)
        if (!alive) return
        up()
        i += 1
        await wait(i % 6 === 0 ? 1900 : 820)
      }
    }
    run()
    return () => {
      alive = false
      timers.forEach((t) => window.clearTimeout(t))
      held.current = false
      p.stop()
    }
  }, [inView, reduce, own, p, down, up])

  const press = () => {
    setOwn((n) => n + 1)
    // let the demonstration's own clean-up run before this press begins
    window.setTimeout(() => {
      byHand.current = true
      down()
      animate(p, 1, { duration: reduce ? 0.01 : 0.6, ease: [0.05, 0.6, 0.35, 1] })
    }, 0)
  }
  const release = () => {
    window.setTimeout(async () => {
      if (!held.current) return
      // even the quickest tap moves the key a little
      if (p.get() < 0.4) await animate(p, 0.44, { duration: 0.06 })
      up()
    }, 0)
  }

  const y = useTransform(p, (v) => `${v * TRAVEL}cqh`)
  const fold = useTransform(p, (v) => 1 - (v * 95) / 134)
  const lineY = useTransform(line, (v) => `${REST + v * TRAVEL}cqh`)

  const letters = typed.map((t) => (
    <motion.span key={t.id} initial={{ y: -10 }} animate={{ y: 0 }} transition={{ duration: 0.2 }} className={t.ok ? '' : 'key-missed'}>
      a
    </motion.span>
  ))

  return (
    <section ref={ref} className="band-sky key-stage relative isolate overflow-hidden">
      <div className="key-pic">
        <img
          src="/media/noma-key-plate.webp"
          srcSet="/media/noma-key-plate-sm.webp 1200w, /media/noma-key-plate-md.webp 1640w, /media/noma-key-plate.webp 2400w"
          sizes="(min-width: 768px) 120vw, 140vw"
          width={2400}
          height={1350}
          alt="Concept render of one Noma key from the side: a graphite cap over a smoked switch, with a small navy magnet and a spring inside it, above a sensor on the board."
          loading="lazy"
          decoding="async"
          draggable={false}
          className="key-plate absolute inset-0 h-full w-full select-none"
        />
        <motion.img src="/media/noma-key-spring.webp" alt="" draggable={false} className="absolute" style={{ left: '61.103%', top: '75.556%', width: '8.529%', height: '8.758%', originY: 1, scaleY: fold }} />
        <div className="absolute overflow-hidden" style={{ left: '59.632%', top: '69.15%', width: '11.912%', height: '15.0%' }}>
          <motion.img src="/media/noma-key-magnet.webp" alt="" draggable={false} className="absolute left-0 w-full max-w-none" style={{ top: '-43.57%', height: '92.37%', y }} />
        </div>
        <div className="absolute overflow-hidden" style={{ left: '56.066%', top: '49.02%', width: '18.934%', height: '9.22%' }}>
          <motion.img src="/media/noma-key-stem.webp" alt="" draggable={false} className="absolute inset-x-0 top-0 h-full w-full" style={{ y }} />
        </div>
        <motion.div aria-hidden className="key-line absolute inset-x-[-40%] top-0" style={{ y: lineY }}>
          <span className={`block h-[3px] bg-navy md:h-[2px] transition-transform duration-150 ${over ? 'scale-y-[2.6]' : ''}`} />
          <span className="key-typed on-line">{letters}</span>
          <span className="key-hint on-line">{own && note ? NOTES[note] : HINT}</span>
        </motion.div>
        <motion.button
          type="button"
          aria-label="Press the key. A quick tap is a light press, holding goes all the way down."
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            press()
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={(e) => {
            if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return
            e.preventDefault()
            press()
          }}
          onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && release()}
          onBlur={release}
          onContextMenu={(e) => e.preventDefault()}
          className="key-cap absolute"
          style={{ left: '42.279%', top: '26.928%', width: '46.324%', height: '26.144%', y }}
        >
          <img src="/media/noma-key-cap.webp" alt="" draggable={false} className="h-full w-full select-none" />
        </motion.button>
      </div>

      <div className="key-words pointer-events-none relative">
        <h2 className={H2}>It meets your finger halfway.</h2>
        <p className={`${BODY} mt-5 max-w-[38ch] sm:text-[18px]`}>
          <TruePress text="A key types when it crosses its line. On most keyboards that line never moves. With True Press, it shifts to suit the way you press." />
        </p>
      </div>
      {/* phones: heading, text, letters, note and key follow each other down the page, so none can land on another */}
      <div aria-hidden className="key-readout pointer-events-none relative">
        <p className="key-typed">{letters}</p>
        <p className="key-hint mt-3">{own && note ? NOTES[note] : HINT}</p>
      </div>
    </section>
  )
}
