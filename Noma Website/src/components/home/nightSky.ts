/** The same sky every time. */
function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// From cool blue-white to warm, about as strongly as the eye sees it.
const TINTS = ['196 212 255', '218 228 255', '240 243 255', '255 250 240', '255 232 206']

/**
 * Stars as they look on a clear night: a great many faint points, very few
 * bright ones, sharp, slightly tinted, clumping toward the Milky Way, thinning
 * out near the horizon and lost in the light around the moon.
 */
export function drawStars(canvas: HTMLCanvasElement, w: number, h: number, moon: { x: number; y: number; r: number }) {
  const scale = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const c = canvas.getContext('2d')!
  c.setTransform(scale, 0, 0, scale, 0, 0)
  const r = random(11)
  const count = Math.round((w * h) / 330)
  for (let i = 0; i < count; i++) {
    const x = r() * w
    let y = r() * h * 0.58
    // a third of the faint ones belong to a wide, uneven band across the sky
    const inBand = i % 3 === 0
    if (inBand) y = h * (0.6 - 0.62 * (x / w)) + (r() + r() + r() - 1.5) * h * 0.3
    // each step brighter is a few times rarer
    const bright = Math.min(1, 0.08 * (1 - r()) ** -0.62) * (inBand ? 0.6 : 1)
    const tint = TINTS[Math.floor(r() * TINTS.length)]
    const fromMoon = Math.hypot(x - moon.x, y - moon.y) / moon.r
    const alpha = bright * Math.min(1, Math.max(0, (fromMoon - 1.1) / 3)) * Math.min(1, Math.max(0, (0.55 - y / h) / 0.22))
    if (y < 0 || alpha < 0.03) continue
    const size = 0.42 + bright * 0.72
    c.fillStyle = `rgb(${tint} / ${Math.min(1, alpha * 1.8)})`
    c.beginPath()
    c.arc(x, y, size, 0, 7)
    c.fill()
    if (bright > 0.75) {
      c.fillStyle = `rgb(${tint} / ${alpha * 0.1})`
      c.beginPath()
      c.arc(x, y, size * 2.4, 0, 7)
      c.fill()
    }
  }
}
