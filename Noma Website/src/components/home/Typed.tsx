/** The line itself. The part still to come holds its place, so words never jump to a new row. */
export function Line({ text, n, caret = true }: { text: string; n: number; caret?: boolean }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.slice(0, n)}
        {caret && <span className="caret" />}
        <span className="invisible">{text.slice(n)}</span>
      </span>
    </>
  )
}

/** A line typed with slips in it: a wrong letter stays until the space after its word, then the one that was meant is there. */
export function FixedLine({ hit, meant, n, caret = true }: { hit: string; meant: string; n: number; caret?: boolean }) {
  const words = meant.split(' ').map((word, i, all) => ({ word, from: all.slice(0, i).join(' ').length + (i ? 1 : 0) }))
  return (
    <>
      <span className="sr-only">{meant}</span>
      <span aria-hidden>
        {words.map(({ word, from }) => (
          <span key={from}>
            <span className="whitespace-nowrap">
              {[...word].map((right, i) => {
                const at = from + i
                return (
                  <span key={at}>
                    {caret && at === n && <span className="caret" />}
                    {at < n && hit[at] !== right && n <= from + word.length ? (
                      <span>{hit[at]}</span>
                    ) : at < n && hit[at] !== right ? (
                      <span className="fix-letter">
                        <span className="fix-right">{right}</span>
                        <span className="fix-slip">{hit[at]}</span>
                      </span>
                    ) : (
                      <span className={at < n ? '' : 'invisible'}>{right}</span>
                    )}
                  </span>
                )
              })}
              {caret && from + word.length === n && <span className="caret" />}
            </span>{' '}
          </span>
        ))}
      </span>
    </>
  )
}
