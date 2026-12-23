/** Published sizes (see design/renders for the full-size originals and crops). */
export const IMAGES = {
  // black, navy and aluminum (2026-12-22). The boards never go under 720px
  // wide (Home.tsx crops them on phones), so their sizes don't either.
  'navy-top': { w: 2400, h: 849, sm: 1200, sizes: '(min-width: 1200px) 1200px, max(100vw, 720px)' },
  'navy-light-top': { w: 2400, h: 849, sm: 1200, sizes: '(min-width: 1200px) 1200px, max(100vw, 720px)' },
  'navy-corner': { w: 1536, h: 863, sm: 900, sizes: '(min-width: 1200px) 1000px, 100vw' },
  'jade-switches': { w: 1536, h: 863, sm: 900, sizes: '(min-width: 1200px) 1000px, 100vw' },
} as const

/** Fetch a render ahead of showing it, so swapping to it doesn't flash. */
export function preloadStage(name: keyof typeof IMAGES) {
  const img = new Image()
  img.sizes = IMAGES[name].sizes
  img.srcset = `/media/noma-${name}-sm.webp ${IMAGES[name].sm}w, /media/noma-${name}.webp ${IMAGES[name].w}w`
}
