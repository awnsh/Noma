const NAME = 'True Press'

/** Sets the name True Press the same way wherever it comes up in a line: the wide font, semibold, never split over two lines. */
export default function TruePress({ text = NAME }: { text?: string }) {
  return text.split(NAME).map((part, i) => (
    <span key={i}>
      {i > 0 && <span className="whitespace-nowrap font-wide font-semibold text-ink">{NAME}</span>}
      {part}
    </span>
  ))
}
