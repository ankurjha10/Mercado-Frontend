const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'hr',
  'a',
])

const VOID_TAGS = new Set(['br', 'hr'])

export function stripHtmlText(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function isRichHtml(value: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(value)
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function extractSafeHref(attrs: string): string | null {
  const match = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i)
  const raw = (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim()
  if (!raw) return null
  try {
    const parsed = new URL(raw, 'https://mercado.local')
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return raw
    }
  } catch {
    return null
  }
  return null
}

/** Deterministic allowlist HTML sanitizer for product descriptions (safe on both SSR and client). */
export function sanitizeRichHtml(dirty: string): string {
  const withoutDangerousBlocks = dirty
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*\/?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')

  return withoutDangerousBlocks.replace(/<(\/?)([a-zA-Z0-9-]+)([^>]*)>/g, (_, slash: string, rawTag: string, attrs: string) => {
    const tag = rawTag.toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) return ''
    if (slash) return VOID_TAGS.has(tag) ? '' : `</${tag}>`
    if (VOID_TAGS.has(tag)) return `<${tag} />`
    if (tag === 'a') {
      const safeHref = extractSafeHref(attrs)
      if (!safeHref) return '<a>'
      return `<a href="${escapeHtmlAttr(safeHref)}" target="_blank" rel="noopener noreferrer nofollow">`
    }
    return `<${tag}>`
  })
}
