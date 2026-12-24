import nomaMark from '../assets/noma-mark.png'
import nomaWordmark from '../assets/noma-wordmark.png'
import { KIND_LABELS, TYPES } from '../data/typingTest'
import { KINDS, topKind, type Result, type TypistType } from './typingMistakes'

const W = 1080
const H = 1350
const PAD = 88
const INK = '#0f1a33'
const MUTED = '#33415c'
const NAVY = '#1d3366'
const SKY = '#c6d4e5'

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

/** The logo files are shapes, not colours: this fills one with ink. */
function inked(img: HTMLImageElement, w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')!
  x.drawImage(img, 0, 0, w, h)
  x.globalCompositeOperation = 'source-in'
  x.fillStyle = INK
  x.fillRect(0, 0, w, h)
  return c
}

/**
 * The picture people share: their type, the biggest share, one bar chart, the
 * logo and the address. Made here in the browser. Never the text they typed.
 */
export async function drawResultPicture(result: Result, type: TypistType): Promise<File | null> {
  try {
    const font = (weight: number, size: number) => `${weight} ${size}px "Mona Sans Variable", sans-serif`
    const [mark, word, clouds] = await Promise.all([
      load(nomaMark),
      load(nomaWordmark),
      load('/media/noma-clouds-tall.webp'),
      document.fonts.load(font(600, 100)),
      document.fonts.load(font(500, 40)),
    ])
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const c = canvas.getContext('2d')
    if (!c) return null

    // sky: a flat colour that the clouds rise into at the foot
    c.fillStyle = SKY
    c.fillRect(0, 0, W, H)
    const cloudH = (W * clouds.height) / clouds.width
    const top = H - 560
    c.drawImage(clouds, 0, top, W, cloudH)
    const fade = c.createLinearGradient(0, top, 0, top + 330)
    fade.addColorStop(0, SKY)
    fade.addColorStop(1, 'rgb(198 212 229 / 0)')
    c.fillStyle = fade
    c.fillRect(0, top - 1, W, 332)

    c.textBaseline = 'alphabetic'
    c.drawImage(inked(mark, 62, 40), PAD, 84)
    c.drawImage(inked(word, 226, 32), PAD + 84, 88)

    const text = (s: string, x: number, y: number, weight: number, size: number, color: string, align: CanvasTextAlign = 'left') => {
      c.font = font(weight, size)
      c.fillStyle = color
      c.textAlign = align
      c.fillText(s, x, y)
    }

    text('What kind of typist are you?', PAD, 246, 500, 38, MUTED)
    const name = TYPES[type].name
    let size = 150
    c.letterSpacing = '-5px'
    do c.font = font(600, size--)
    while (c.measureText(name).width > W - PAD * 2)
    text(name, PAD, 392, 600, size, INK)
    c.letterSpacing = '0px'

    const top1 = topKind(result.counts)
    const clean = type === 'clean-one'
    const big = clean ? `${Math.round(result.accuracy)}%` : `${Math.round((100 * result.counts[top1]) / result.total)}%`
    c.letterSpacing = '-4px'
    text(big, PAD, 570, 600, 120, NAVY)
    const after = PAD + c.measureText(big).width + 28
    c.letterSpacing = '0px'
    text(clean ? 'accuracy' : 'of my mistakes:', after, 520, 500, 36, MUTED)
    text(clean ? 'counting the ones I fixed' : KIND_LABELS[top1].meaning.toLowerCase(), after, 568, 500, 36, MUTED)

    const most = Math.max(1, ...KINDS.map((k) => result.counts[k]))
    KINDS.forEach((k, i) => {
      const y = 674 + i * 92
      text(KIND_LABELS[k].name, PAD, y, 600, 36, INK)
      text(String(result.counts[k]), W - PAD, y, 600, 36, INK, 'right')
      c.fillStyle = 'rgb(15 26 51 / 0.1)'
      c.fillRect(PAD, y + 18, W - PAD * 2, 16)
      c.fillStyle = NAVY
      c.fillRect(PAD, y + 18, ((W - PAD * 2) * result.counts[k]) / most, 16)
    })

    text('nomashift.com/typing-test', PAD, H - 88, 600, 42, INK)

    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
    return blob && new File([blob], 'noma-typing-test.png', { type: 'image/png' })
  } catch {
    return null
  }
}
