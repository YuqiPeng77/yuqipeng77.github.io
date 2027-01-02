// Build native fragment links from the rendered CV so headings stay the source of truth.
export function mountCvIndex(body: HTMLElement, index: HTMLElement) {
  const links = Array.from(body.querySelectorAll('h2[id]'), (heading) => {
    const link = document.createElement('a')
    link.href = '#' + encodeURIComponent(heading.id)
    link.textContent = heading.textContent
    return link
  })
  const wasHidden = index.hidden
  index.append(...links)
  index.hidden = links.length === 0
  return () => {
    links.forEach((link) => link.remove())
    index.hidden = wasHidden
  }
}

const body = document.querySelector<HTMLElement>('[data-cv-body]')
const index = document.querySelector<HTMLElement>('[data-cv-index]')
if (body && index) mountCvIndex(body, index)
