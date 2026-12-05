const hasUnsafeCharacters = (href: string) => /[\\\s]/.test(href)
  || [...href].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)

/** URLs supplied by a public profile or CMS must remain ordinary web links. */
export function publicWebUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const href = value.trim()
  if (!/^https?:\/\//i.test(href) || hasUnsafeCharacters(href)) return null
  try {
    const url = new URL(href)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

/** CMS links may also point to a path on Updro; protocol-relative URLs may not. */
export function publicContentHref(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const href = value.trim()
  if (/^\/(?!\/)/.test(href) && !hasUnsafeCharacters(href)) return href
  return publicWebUrl(href)
}
