/**
 * The night sky over the dare (TryTest.tsx): a canvas with exactly STARS stars,
 * one for each slip in an hour of typing at five a minute. Everything is a
 * function of how far the visitor has scrolled, so it plays backwards too.
 */
export const STARS = 300

/** Where each part of the scene falls, as a share of the scroll through it. */
export const BEATS = {
  type: [0.05, 0.4],
  fly: 0.1,
  count: [0.53, 0.73],
  reveal: [0.77, 0.87],
} as const

const WHITE = '226 234 255'
const CORAL = '255 140 112'

export const part = (p: number, from: number, to: number) => Math.min(1, Math.max(0, (p - from) / (to - from)))
const smooth = (t: number) => t * t * (3 - 2 * t)

/** How many stars are out. Slow at first, then they pour in. */
export function starsOut(p: number, landed: number) {
  const t = part(p, ...BEATS.count)
  return t === 0 ? landed : landed + (STARS - landed) * t * t * (1.6 - 0.6 * t)
}

/** The same sky every time. */
function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

interface Star {
  x: number
  y: number
  size: number
  beat: number
}

function scatter(): Star[] {
  const r = random(7)
  const stars: Star[] = []
  while (stars.length < STARS) {
    // the farthest of a few tries, so they spread out without looking placed
    let best = { x: 0, y: 0 }
    let far = -1
    for (let k = 0; k < 6; k++) {
      const at = { x: 0.015 + r() * 0.97, y: 0.02 + r() ** 1.15 * 0.8 }
      let near = 9
      for (const s of stars) near = Math.min(near, (s.x - at.x) ** 2 + (s.y - at.y) ** 2)
      if (near > far) [best, far] = [at, near]
    }
    stars.push({ ...best, size: 0.55 + r() ** 5 * 1.9, beat: r() * 6.28 })
  }
  // the four slips land high and well apart
  ;[[0.58, 0.13], [0.86, 0.2], [0.72, 0.36], [0.93, 0.44]].forEach(([x, y], i) => Object.assign(stars[i], { x, y, size: 2.1 }))
  return stars
}

/** A star drawn once and stamped: a small core in a soft glow. */
function stamp(color: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!
  const glow = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, `rgb(${color} / 1)`)
  glow.addColorStop(0.1, `rgb(${color} / 0.95)`)
  glow.addColorStop(0.2, `rgb(${color} / 0.3)`)
  glow.addColorStop(0.5, `rgb(${color} / 0.07)`)
  glow.addColorStop(1, `rgb(${color} / 0)`)
  x.fillStyle = glow
  x.fillRect(0, 0, 64, 64)
  return c
}

export interface Slip {
  /** Where on screen the slip was made. */
  x: number
  y: number
  /** When it is put right, as a share of the scroll. */
  at: number
}

export function nightSky(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const stars = scatter()
  const white = stamp(WHITE)
  const coral = stamp(CORAL)
  const dust = document.createElement('canvas')
  let w = 0
  let h = 0
  let slips: Slip[] = []
  let quiet: DOMRect[] = []

  return {
    /** `words` is where the smaller lines and the closing one sit: stars behind them are dimmed so they read. */
    layout(width: number, height: number, from: Slip[], words: DOMRect[]) {
      w = width
      h = height
      slips = from
      quiet = words
      const scale = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = dust.width = Math.round(w * scale)
      canvas.height = dust.height = Math.round(h * scale)
      c.setTransform(scale, 0, 0, scale, 0, 0)
      const d = dust.getContext('2d')!
      d.setTransform(scale, 0, 0, scale, 0, 0)
      const r = random(21)
      // far-off dust, too faint to be mistaken for the ones that count
      for (let i = 0; i < (w * h) / 1900; i++) {
        const along = r()
        const spread = (r() + r() + r() - 1.5) * 0.34
        const y = i % 3 ? 0.62 - along * 0.5 + spread : r()
        d.fillStyle = `rgb(170 188 235 / ${0.14 + r() * 0.36})`
        d.beginPath()
        d.arc(along * w, y * h, 0.4 + r() * 0.55, 0, 7)
        d.fill()
      }
    },

    draw(p: number, time: number) {
      c.clearRect(0, 0, w, h)
      c.drawImage(dust, 0, 0, w, h)
      const unit = Math.min(1.25, Math.max(0.8, w / 1300))
      const put = (img: HTMLCanvasElement, x: number, y: number, size: number, alpha: number) => {
        if (alpha <= 0.01) return
        const s = size * 26 * unit
        c.globalAlpha = Math.min(1, alpha)
        c.drawImage(img, x - s / 2, y - s / 2, s, s)
      }

      // each slip leaves its letter and streaks up into place
      slips.forEach((slip, i) => {
        const star = stars[i]
        const t = part(p, slip.at, slip.at + BEATS.fly)
        if (t === 0) return
        const spot = (u: number) => {
          const e = 1 - (1 - u) ** 2.4
          const bow = Math.sin(e * Math.PI) * h * 0.1
          return [slip.x + (star.x * w - slip.x) * e, slip.y + (star.y * h - slip.y) * e - bow] as const
        }
        if (t < 1) for (let k = 22; k > 0; k--) put(coral, ...spot(Math.max(0, t - k * 0.013)), 1.15 * (1 - k / 26), 0.5 * (1 - k / 23) * (1 - t ** 5))
        const land = 1 + Math.sin(part(p, slip.at + BEATS.fly * 0.9, slip.at + BEATS.fly * 1.4) * Math.PI) * 0.8
        put(coral, ...spot(t), star.size * land, 1)
      })

      const out = starsOut(p, slips.length)
      // the turn to coral runs outward from where the slips landed
      const turn = part(p, ...BEATS.reveal)
      const wave = turn * 1.5
      for (let i = slips.length; i < STARS && i < out; i++) {
        const s = stars[i]
        const fresh = Math.min(1, (out - i) / 7)
        const x = s.x * w
        const y = s.y * h
        const m = turn === 0 ? 0 : smooth(part(wave - Math.hypot(s.x - 0.78, (s.y - 0.28) * 0.8), 0, 0.22))
        const behind = quiet.some((q) => x > q.left - 12 && x < q.right + 12 && y > q.top - 8 && y < q.bottom + 8)
        const alpha = fresh * (0.82 + 0.18 * Math.sin(time / 700 + s.beat)) * (behind ? 0.28 : 1)
        const size = s.size * (1 + (1 - fresh) * 1.4 + Math.sin(m * Math.PI) * 1.1 + m * 0.18)
        put(white, x, y, size, alpha * (1 - m))
        put(coral, x, y, size, alpha * m)
      }
      c.globalAlpha = 1
    },
  }
}
