import { useEffect, useRef } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'

const TALL = '(max-aspect-ratio: 6/5)'
const PHONE = '(max-width: 599px) and (max-aspect-ratio: 6/5)'

/**
 * The keyboard alone in the sky. `spin` turns over the clouds in the hero;
 * `away` is the same sky later on, with the keyboard far off (a still).
 * The still loads first and is the loop's first frame, so the film starts
 * without a jump. It plays only while on screen and never for visitors who
 * ask for less motion. Each shape of window has its own framing: wide, mid
 * (upright tablets) and tall (phones).
 */
export default function Scene({ name, alt, priority = false }: { name: 'spin' | 'away'; alt: string; priority?: boolean }) {
  const reduce = useReducedMotion()
  const film = name === 'spin'
  const video = useRef<HTMLVideoElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { margin: '10% 0px 10% 0px' })

  useEffect(() => {
    const v = video.current
    if (!v) return
    if (!inView || reduce) {
      v.pause()
      return
    }
    const phone = window.matchMedia(PHONE)
    const tall = window.matchMedia(TALL)
    let stale = false
    const play = async () => {
      const shape = phone.matches ? 'tall' : tall.matches ? 'mid' : 'wide'
      if (v.dataset.shape !== shape) {
        // Safari only streams video from servers that send it in pieces, and
        // the host does not, so the (about 1 MB) file is fetched whole first.
        try {
          const res = await fetch(`/media/noma-sky-spin-${shape}.mp4`)
          if (!res.ok) return
          const blob = await res.blob()
          if (stale) return
          if (v.src) URL.revokeObjectURL(v.src)
          v.src = URL.createObjectURL(blob)
          v.dataset.shape = shape
        } catch {
          return // offline or interrupted; the still stays up
        }
      }
      // the browser may refuse to autoplay (battery saver); the still stays up
      v.play().catch(() => {})
    }
    play()
    phone.addEventListener('change', play)
    tall.addEventListener('change', play)
    return () => {
      stale = true
      phone.removeEventListener('change', play)
      tall.removeEventListener('change', play)
    }
  }, [inView, reduce])

  const cover = 'absolute inset-0 h-full w-full object-cover'
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <picture>
        <source media={PHONE} srcSet={`/media/noma-sky-${name}-tall.webp`} />
        {film && <source media={TALL} srcSet="/media/noma-sky-spin-mid.webp" />}
        <img
          src={`/media/noma-sky-${name}-wide.webp`}
          width={1920}
          height={1080}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          draggable={false}
          className={`${cover} select-none`}
        />
      </picture>
      {film && !reduce && (
        <video ref={video} muted loop playsInline preload="none" aria-hidden tabIndex={-1} className={`${cover} pointer-events-none`} />
      )}
    </div>
  )
}
