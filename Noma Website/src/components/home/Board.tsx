import { memo } from 'react'

const W = 2326
const H = 776

/** One keyboard, cut out of its concept render. */
function Board({ finish }: { finish: 'light' | 'dark' }) {
  return (
    <div className="board relative shrink-0">
      <div className="board-shadow" />
      <img
        src={`/media/noma-site-board-${finish}.webp`}
        srcSet={`/media/noma-site-board-${finish}-sm.webp 1163w, /media/noma-site-board-${finish}-md.webp 1400w, /media/noma-site-board-${finish}.webp 2326w`}
        sizes="(min-width: 1024px) 80vw, 118vw"
        width={W}
        height={H}
        alt=""
        decoding="async"
        loading="lazy"
        draggable={false}
        className="relative block h-full w-full select-none"
      />
    </div>
  )
}
export default memo(Board)
