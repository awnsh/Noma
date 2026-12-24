// Writes rendered HTML into dist/client/ (the static files; the Cloudflare
// plugin builds the Worker beside it), inside <div id="root">, after
// `vite build` has produced the client bundle and the SSR build has produced
// dist-ssr/entry-server.js:
//
// - index.html: the homepage. Head tags (meta, OG, icons) are untouched.
// - typing-test/index.html: the typing test, with its own title, description,
//   canonical link and link preview, so none of the homepage shows first.
import { mkdirSync, readFileSync, writeFileSync } from 'fs'
import { fileURLToPath, pathToFileURL } from 'url'
import { dirname, resolve } from 'path'

// fileURLToPath rather than import.meta.dirname, which older Node lacks.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { render, TYPING_TEST_PAGE } = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href)

const client = resolve(root, 'dist/client')
const template = readFileSync(resolve(client, 'index.html'), 'utf8')
const EMPTY_ROOT = '<div id="root"></div>'
if (!template.includes(EMPTY_ROOT)) throw new Error('dist/client/index.html has no empty #root to fill')

function write(html, url, file) {
  const markup = render(url)
  mkdirSync(dirname(resolve(client, file)), { recursive: true })
  // a function, so a $ in the markup is not read as a replacement pattern
  writeFileSync(resolve(client, file), html.replace(EMPTY_ROOT, () => `<div id="root">${markup}</div>`))
  console.log(`prerendered ${url} into dist/client/${file} (${Math.round(markup.length / 1024)} KB of markup)`)
}

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Points one page's head at itself. Fails loudly if a tag is gone from index.html. */
function withHead(html, page) {
  const url = `https://nomashift.com${page.path}`
  const set = (pattern, value) => {
    if (!pattern.test(html)) throw new Error(`index.html head is missing ${pattern}`)
    html = html.replace(pattern, (_, before, after) => before + escape(value) + after)
  }
  const meta = (name, value) => set(new RegExp(`(<meta\\s+(?:name|property)="${name}"\\s+content=")[^"]*(")`), value)
  set(/(<title>)[^<]*(<\/title>)/, page.title)
  set(/(<link rel="canonical" href=")[^"]*(")/, url)
  meta('description', page.description)
  meta('og:url', url)
  for (const site of ['og', 'twitter']) {
    meta(`${site}:title`, page.title)
    meta(`${site}:description`, page.description)
    meta(`${site}:image`, page.image)
  }
  return html
}

write(template, '/', 'index.html')
write(withHead(template, TYPING_TEST_PAGE), TYPING_TEST_PAGE.path, 'typing-test/index.html')
