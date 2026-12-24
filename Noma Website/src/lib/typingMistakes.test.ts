import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CLIP_WINDOW_MS, keysTouch, TypingRun, typistType } from './typingMistakes.ts'

const codeOf = (c: string) =>
  c === ' ' ? 'Space' : c === '.' ? 'Period' : c === ',' ? 'Comma' : `Key${c.toUpperCase()}`

/** Types `keys` at an easy pace. `<` is backspace, `{` deletes back to the start of the word. */
function type(target: string, keys: string, gap = 150) {
  const run = new TypingRun(target)
  let t = 0
  for (const k of keys) {
    t += gap
    if (k === '<') run.backspace()
    else if (k === '{') run.backspace(true)
    else run.press(k, codeOf(k), t)
  }
  return run
}
const count = (target: string, keys: string, gap?: number) => {
  const r = type(target, keys, gap).result(60000)
  return { ...r.counts, fixed: r.fixed }
}
const none = { extra: 0, wrong: 0, missed: 0, swapped: 0, fixed: 0 }

test('a perfect run has no mistakes', () => {
  assert.deepEqual(count('a string of words.', 'a string of words.'), none)
})

test('each kind, left in the text', () => {
  assert.deepEqual(count('string ', 'strting '), { ...none, extra: 1 })
  assert.deepEqual(count('string ', 'stribg '), { ...none, wrong: 1 })
  assert.deepEqual(count('string ', 'sting '), { ...none, missed: 1 })
  assert.deepEqual(count('string ', 'stirng '), { ...none, swapped: 1 })
})

test('each kind, fixed', () => {
  assert.deepEqual(count('string ', 'strting<<<<ing '), { ...none, extra: 1, fixed: 1 })
  assert.deepEqual(count('string ', 'stribg<<ng '), { ...none, wrong: 1, fixed: 1 })
  assert.deepEqual(count('string ', 'sting<<<ring '), { ...none, missed: 1, fixed: 1 })
  assert.deepEqual(count('string ', 'stirng<<<<ring '), { ...none, swapped: 1, fixed: 1 })
})

test('a wrong letter fixed straight away', () => {
  assert.deepEqual(count('string ', 'strib<ng '), { ...none, wrong: 1, fixed: 1 })
})

test('making the same slip again after fixing it is a second mistake', () => {
  assert.deepEqual(count('string ', 'strib<b<ng '), { ...none, wrong: 2, fixed: 2 })
})

test('one mistake seen by two backspace stretches counts once', () => {
  // the first stretch deletes only the g, the second reaches the b
  assert.deepEqual(count('string ', 'stribg<g<<ng '), { ...none, wrong: 1, fixed: 1 })
  // an unfixed mistake early on stays one mistake through later rework
  assert.deepEqual(count('string along ', 'stribg along<<<<long<<ng '), { ...none, wrong: 1 })
})

test('two mistakes in one word, one fixed', () => {
  assert.deepEqual(count('keyboard ', 'keyyboatd<<rd '), { ...none, extra: 1, wrong: 1, fixed: 1 })
})

test('retyping letters that were already right is not a mistake', () => {
  assert.deepEqual(count('string ', 'stri<<ring '), none)
  assert.deepEqual(count('a string ', 'a string{string '), none)
})

test('an unfinished last word is not missing letters', () => {
  assert.deepEqual(count('a string of words', 'a stri'), none)
  assert.deepEqual(count('a string of words', 'a strti'), { ...none, extra: 1 })
})

test('a wrong word is wrong letters, not extra ones', () => {
  assert.deepEqual(count('had left it ', 'had hafl<<<<left it '), { ...none, wrong: 3, fixed: 3 })
})

test('slips caught on the very next key keep their kind', () => {
  assert.deepEqual(count('was still on ', 'was stilll< on '), { ...none, extra: 1, fixed: 1 })
  assert.deepEqual(count('half a loaf ', 'hafl<<lf a loaf '), { ...none, swapped: 1, fixed: 1 })
  assert.deepEqual(count('when I came ', 'wen<<hen I came '), { ...none, missed: 1, fixed: 1 })
  assert.deepEqual(count('one two ', 'oqqqq<<<<ne two '), { ...none, extra: 3, wrong: 1, fixed: 4 })
})

test('a passage counted by hand', () => {
  // wrong: kitcj, losf, breqd. swapped: lihgt, hafl. extra: stilll, downstairts, tablle. missed: wen, sombody.
  const target = 'The kitchen light was still on when I came downstairs, and somebody had left half a loaf of bread on the table. '
  const keys = 'The kitcj<hen lihgt was stilll< on wen<<hen I came downstairts, and sombody had left hafl<<lf a losf of breqd<<ad on the tablle. '
  assert.deepEqual(count(target, keys), { extra: 3, wrong: 3, missed: 2, swapped: 2, fixed: 5 })
})

test('double letters', () => {
  assert.deepEqual(count('letter ', 'letter '), none)
  assert.deepEqual(count('letter ', 'leter '), { ...none, missed: 1 })
  assert.deepEqual(count('letter ', 'leter<<ter '), { ...none, missed: 1, fixed: 1 })
  assert.deepEqual(count('string ', 'strring '), { ...none, extra: 1 })
  assert.deepEqual(count('string ', 'strring<<<<ing '), { ...none, extra: 1, fixed: 1 })
})

test('a held key counts once', () => {
  const run = new TypingRun('string')
  run.press('s', 'KeyS', 0)
  for (let i = 1; i < 20; i++) run.press('s', 'KeyS', i * 30, true)
  assert.equal(run.typed, 's')
  assert.equal(run.presses.length, 1)
})

test('spaces: one left out, one too many, and one inside a word', () => {
  assert.deepEqual(count('the cat sat ', 'thecat sat '), { ...none, missed: 1 })
  assert.deepEqual(count('the cat sat ', 'the  cat sat '), { ...none, extra: 1 })
  assert.deepEqual(count('the string ', 'the st ring '), { ...none, extra: 1 })
})

test('a missed letter does not put the rest of the passage out of step', () => {
  assert.deepEqual(count('the string was long and the day was short.', 'the sting was long and the day was short.'), {
    ...none,
    missed: 1,
  })
})

test('capitals are not counted', () => {
  assert.deepEqual(count('The cat', 'the cat'), none)
})

test('keys that make no letter are ignored', () => {
  const run = new TypingRun('string')
  run.press('Shift', 'ShiftLeft', 0)
  run.press('ArrowLeft', 'ArrowLeft', 10)
  assert.equal(run.presses.length, 0)
})

test('neighbours come from the physical board', () => {
  assert.ok(keysTouch('KeyR', 'KeyT'))
  assert.ok(keysTouch('KeyG', 'KeyT'))
  assert.ok(keysTouch('KeyN', 'Space'))
  assert.ok(!keysTouch('KeyQ', 'Space'))
  assert.ok(!keysTouch('KeyA', 'KeyD'))
  assert.ok(!keysTouch('KeyR', 'KeyR'))
})

test('clipped: a neighbour within the window, on either side', () => {
  const clipped = (strayAt: number, stray = 't') => {
    const run = new TypingRun('string')
    run.press('s', 'KeyS', 0)
    run.press('t', 'KeyT', 200)
    run.press('r', 'KeyR', 400)
    run.press(stray, codeOf(stray), 400 + strayAt)
    run.press('i', 'KeyI', 900)
    return run.result(1000)
  }
  assert.equal(clipped(CLIP_WINDOW_MS).clipped, 1)
  assert.equal(clipped(CLIP_WINDOW_MS + 1).clipped, 0)
  assert.equal(clipped(30, 'p').clipped, 0)
  assert.equal(clipped(30, 'p').counts.extra, 1)
})

test('a clipped key fixed straight away is extra, not wrong', () => {
  const run = new TypingRun('string')
  run.press('s', 'KeyS', 0)
  run.press('t', 'KeyT', 200)
  run.press('r', 'KeyR', 400)
  run.press('t', 'KeyT', 430)
  run.backspace()
  run.press('i', 'KeyI', 900)
  const r = run.result(1000)
  assert.deepEqual(r.counts, { extra: 1, wrong: 0, missed: 0, swapped: 0 })
  assert.equal(r.clipped, 1)
  assert.equal(r.fixed, 1)
})

test('next door: only when the wrong key touches the right one', () => {
  assert.equal(type('string ', 'stribg ').result(1000).nextDoor, 1)
  assert.equal(type('string ', 'striqg ').result(1000).nextDoor, 0)
})

test('next door follows the layout, not the letters', () => {
  // Dvorak: h is on KeyJ, t on KeyK, n on KeyL. t for h is one key over.
  const dvorak = new Map([['h', 'KeyJ'], ['t', 'KeyK'], ['e', 'KeyD']])
  const run = new TypingRun('the', dvorak)
  run.press('t', 'KeyK', 0)
  run.press('t', 'KeyK', 200)
  run.press('e', 'KeyD', 400)
  assert.equal(run.result(1000).nextDoor, 1)
})

test('key timing is kept for lab files', () => {
  const run = new TypingRun('ab')
  run.press('a', 'KeyA', 10)
  run.press('b', 'KeyB', 60)
  run.release('KeyA', 90)
  run.release('KeyB', 130)
  assert.deepEqual(run.presses.map((p) => [p.position, p.down, p.up]), [[0, 10, 90], [1, 60, 130]])
})

test('typist types', () => {
  const c = (extra: number, wrong: number, missed: number, swapped: number) => ({ extra, wrong, missed, swapped })
  assert.equal(typistType(c(5, 1, 1, 1), 200, 96), 'clipper')
  assert.equal(typistType(c(1, 5, 1, 1), 200, 96), 'drifter')
  assert.equal(typistType(c(1, 1, 5, 1), 200, 96), 'light-touch')
  assert.equal(typistType(c(1, 1, 1, 5), 200, 96), 'racer')
  assert.equal(typistType(c(1, 1, 1, 1), 200, 98), 'clean-one')
  assert.equal(typistType(c(1, 1, 1, 1), 120, 96.7), null)
  assert.equal(typistType(c(9, 0, 0, 0), 99, 91), null)
})

test('the view marks what is wrong and where to type next', () => {
  const v = type('string', 'strti').view()
  assert.deepEqual(v.letters, ['right', 'right', 'right', 'right'])
  assert.equal(v.extras.get(3), 't')
  assert.equal(v.next, 4)
  assert.ok(type('string', 'string').view().done)
  assert.ok(!type('string', 'strinh').view().done)
})
