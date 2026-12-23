import { memo, useMemo, type CSSProperties } from 'react'

/** The render's size, one key's size, and where each letter sits on it. */
const W = 2326
const H = 776
const KW = 120
const KH = 125
const KEYS = Object.fromEntries(
  'Q:244,177 W:381,177 E:518,177 R:654,176 T:790,176 Y:925,176 U:1061,176 I:1196,176 O:1332,176 P:1468,176 A:294,322 S:430,322 D:566,321 F:702,321 G:837,321 H:972,321 J:1108,320 K:1244,320 L:1379,320 Z:362,466 X:498,466 C:634,466 V:769,466 B:904,466 N:1039,466 M:1174,465'
    .split(' ')
    .map((k) => [k[0].toLowerCase(), k.slice(2).split(',').map(Number)]),
) as Record<string, [number, number]>

/** One keyboard, cut out of its concept render. Letters change colour in place. */
function Board({
  finish,
  lit,
  tuned,
}: {
  finish: 'light' | 'dark'
  /** Letters held down right now. */
  lit?: string
  /** Letters showing their own setting (graphite only). */
  tuned?: string
}) {
  const keys = useMemo(() => Object.entries(KEYS), [])
  return (
    <div className="board relative shrink-0">
      <div className="board-shadow" />
      <img
        src={`/media/noma-site-board-${finish}.webp`}
        srcSet={`/media/noma-site-board-${finish}-sm.webp 1163w, /media/noma-site-board-${finish}.webp 2326w`}
        sizes="(min-width: 1024px) 80vw, 170vw"
        width={W}
        height={H}
        alt=""
        decoding="async"
        loading="lazy"
        draggable={false}
        className="relative block h-full w-full select-none"
      />
      {(['tuned', 'lit'] as const).map((layer) => {
        const on = layer === 'lit' ? lit : tuned
        return (
          on !== undefined &&
          keys.map(([k, [x, y]]) => (
            <span
              key={layer + k}
              className={`${layer === 'lit' ? 'board-press' : 'board-key'} ${on.includes(k) ? 'is-lit' : ''}`}
              style={
                {
                  left: `${(x / W) * 100}%`,
                  top: `${(y / H) * 100}%`,
                  width: `${(KW / W) * 100}%`,
                  height: `${(KH / H) * 100}%`,
                  ...(layer === 'tuned' && {
                    backgroundImage: `url(/media/noma-site-board-${finish}-tuned.webp)`,
                    backgroundSize: `${(W / KW) * 100}% ${(H / KH) * 100}%`,
                    backgroundPosition: `${(x / (W - KW)) * 100}% ${(y / (H - KH)) * 100}%`,
                  }),
                } as CSSProperties
              }
            />
          ))
        )
      })}
    </div>
  )
}
export default memo(Board)
