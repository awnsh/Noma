import type { Kind, TypistType } from '../lib/typingMistakes'

/** Head tags for /typing-test, also written into the prerendered page (scripts/prerender.mjs). */
export const TYPING_TEST_PAGE = {
  path: '/typing-test',
  title: 'What kind of typist are you? | Free typing test by Noma',
  description: 'Take a free 60-second typing test to see the mistakes you make, including the ones you fix without noticing.',
  image: 'https://nomashift.com/og-typing-test.png?v=1',
}

export const PAGE_LINK = 'https://nomashift.com/typing-test'
export const SHARE_LINK = `${PAGE_LINK}?utm_source=share&utm_medium=result`

export const TEST_SECONDS = 60

/** `id` is what is stored and counted; worker/index.ts accepts only these. */
export const KEYBOARDS = [
  { id: 'laptop', label: 'Laptop' },
  { id: 'thin', label: 'Thin desk keyboard' },
  { id: 'tall', label: 'Tall mechanical keyboard' },
  { id: 'other', label: 'Something else' },
] as const
export type KeyboardId = (typeof KEYBOARDS)[number]['id']

export const TYPES: Record<TypistType, { name: string; line: string }> = {
  clipper: { name: 'The Clipper', line: 'Your fingers catch keys they weren’t aiming for.' },
  drifter: { name: 'The Drifter', line: 'You land one key over more than you think.' },
  'light-touch': { name: 'The Light Touch', line: 'Some letters never make it to the screen.' },
  racer: { name: 'The Racer', line: 'Your hands get ahead of each other.' },
  'clean-one': { name: 'The Clean One', line: 'Barely a slip. Show-off.' },
}

export const KIND_LABELS: Record<Kind, { name: string; meaning: string }> = {
  extra: { name: 'Extra', meaning: 'A letter that shouldn’t be there' },
  wrong: { name: 'Wrong', meaning: 'One letter in place of another' },
  missed: { name: 'Missed', meaning: 'A letter left out' },
  swapped: { name: 'Swapped', meaning: 'Two letters in the wrong order' },
}
