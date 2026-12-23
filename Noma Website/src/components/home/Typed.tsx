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
