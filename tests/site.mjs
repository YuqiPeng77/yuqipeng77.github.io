import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { load } from 'cheerio'
import { execFileSync } from 'node:child_process'

const read = (file) => readFileSync('dist/' + file, 'utf8')
const routes = readdirSync('dist', { recursive: true }).filter((path) => path.endsWith('.html'))
const pages = new Map(routes.map((file) => [file, load(read(file))]))
const root = pages.get('index.html')('link[rel=canonical]').attr('href')
function local(url, from) {
  const parsed = new URL(url, new URL(from, root))
  if (parsed.origin !== new URL(root).origin) return
  let file = decodeURIComponent(parsed.pathname.slice(1))
  if (statSync('dist/' + file).isDirectory()) file = file.replace(/\/?$/, '/') + 'index.html'
  file = file.replace(/^\//, '')
  assert.ok(existsSync('dist/' + file), from + ' -> ' + url)
  if (parsed.hash) assert.ok(pages.get(file)('#' + decodeURIComponent(parsed.hash.slice(1))).length)
}
for (const [file, $] of pages)
  test('Links and metadata: ' + file, () => {
    for (const el of $('[href],[src]')) local($(el).attr('href') ?? $(el).attr('src'), file)
    const redirect = $('meta[http-equiv=refresh]').attr('content')
    if (redirect) {
      assert.equal(redirect.split('url=')[1], $('link[rel=canonical]').attr('href'))
      return
    }
    assert.equal($('h1').length, 1)
    assert.equal($('header nav a').length, 5)
    assert.equal(
      $('[id]').length,
      new Set(
        $('[id]')
          .map((_, e) => e.attribs.id)
          .get(),
      ).size,
    )
    assert.equal(
      $('link[rel=canonical]').attr('href'),
      new URL(file.replace(/index.html$/, ''), root).href,
    )
    assert.equal(
      $('meta[property="og:url"]').attr('content'),
      $('link[rel=canonical]').attr('href'),
    )
    local($('meta[property="og:image"]').attr('content'), file)
    for (const img of $('img')) assert.ok($(img).attr('alt'))
  })
test('Required pages and backgrounds', () => {
  for (const file of [
    'index.html',
    'publications/index.html',
    'about/index.html',
    'projects/index.html',
    'cv/index.html',
    '404.html',
    'blog/ripples/index.html',
    'about.html',
    'resume.html',
    'notes/index.html',
  ])
    assert.ok(pages.has(file), file)
  for (const [, url] of read('assets/horizon.css').matchAll(/url\(([^)]+)\)/g))
    local(url, 'index.html')
})
test('Publication links agree across research, news, details and CV', () => {
  const research = pages.get('publications/index.html')
  const links = research('article h2 a')
  assert.ok(links.length)
  for (const item of links) {
    const url = research(item).attr('href')
    const title = research(item).text()
    assert.equal(
      pages
        .get(url.slice(1) + '/index.html')('h1')
        .text(),
      title,
    )
    assert.equal(
      pages
        .get('cv/index.html')('a[href="' + url + '"]')
        .text(),
      title,
    )
    assert.equal(pages.get('about/index.html')('a[href="' + url + '"]').length, 1)
  }
})
test('PDF includes the online CV', () => {
  const normalize = (s) => s.replace(/[\s→•]/g, '')
  const pdf = normalize(
    execFileSync('pdftotext', ['-layout', 'dist/files/Yuqi_Peng_CV.pdf', '-'], {
      encoding: 'utf8',
    }),
  )
  const cv = pages.get('cv/index.html')
  for (const el of cv(
    'article h2,article h3,article p,article li:not(:has(ul)),article strong,article em,article a',
  )) {
    const text = normalize(cv(el).text())
    assert.ok(pdf.includes(text), text)
  }
  assert.doesNotMatch(pdf, /GPA:/)
})
test('About milestones retain their date labels', () => {
  const about = pages.get('about/index.html')
  for (const entry of about('.news p')) {
    assert.ok(about(entry).find('small,time[datetime]').text().trim())
  }
})
