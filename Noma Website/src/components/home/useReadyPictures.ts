import { useEffect } from 'react'

/**
 * Loads and unpacks the pictures further down once the first screen is done,
 * one at a time from the top. Left to load on approach, each one held up the
 * scroll that was heading towards it.
 */
export function useReadyPictures() {
  useEffect(() => {
    let stop = false
    const run = async () => {
      for (const img of document.querySelectorAll<HTMLImageElement>('main img[loading="lazy"]')) {
        if (stop) return
        img.loading = 'eager'
        await img.decode().catch(() => {})
      }
    }
    if (document.readyState === 'complete') run()
    else window.addEventListener('load', run, { once: true })
    return () => {
      stop = true
      window.removeEventListener('load', run)
    }
  }, [])
}
