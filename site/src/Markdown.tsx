import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { useMemo } from 'react'
import type { Entry } from './catalog.ts'
import { t } from './i18n/en.ts'

function render(source: string, entry: Entry) {
  const doc = new DOMParser().parseFromString(marked.parse(source, { async: false }), 'text/html')
  // Relative links are written for GitHub, and "#section" would collide with the hash router.
  const base = entry.kind === 'plugin' ? `${entry.githubUrl}/` : entry.githubUrl
  for (const link of doc.querySelectorAll('a[href]')) {
    const url = URL.parse(link.getAttribute('href')!, base)
    if (!url) continue
    link.setAttribute('href', url.href)
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noreferrer')
  }
  // The site makes no external requests, so an image becomes a link to it.
  for (const image of doc.querySelectorAll('img')) {
    const url = URL.parse(image.getAttribute('src') ?? '', base)
    const text = doc.createElement(url && !image.closest('a') ? 'a' : 'span')
    text.textContent = image.alt || t.image
    if (url && text instanceof HTMLAnchorElement) Object.assign(text, { href: url.href, target: '_blank', rel: 'noreferrer' })
    image.replaceWith(text)
  }
  return DOMPurify.sanitize(doc.body.innerHTML, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target'],
    FORBID_TAGS: ['style', 'form'],
    FORBID_ATTR: ['style', 'src', 'srcset', 'poster', 'background', 'class', 'id', 'name'],
  })
}

export default function Markdown({ source, entry }: { source: string; entry: Entry }) {
  const html = useMemo(() => render(source, entry), [source, entry])
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
}
