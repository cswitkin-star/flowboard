import { describe, expect, it } from 'vitest'
import { readProjectFile } from './test/files'

/** Static checks on shipped config/HTML so audit fixes can't silently regress. */
const vercel = JSON.parse(readProjectFile('vercel.json')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[]
  rewrites: { source: string; destination: string }[]
}
const headersFor = (source: string) =>
  Object.fromEntries(vercel.headers.find((h) => h.source === source)!.headers.map((h) => [h.key, h.value]))

describe('regression: security headers (security audit)', () => {
  const all = headersFor('/(.*)')
  const csp = Object.fromEntries(
    all['Content-Security-Policy'].split(';').map((d) => {
      const [name, ...v] = d.trim().split(/\s+/)
      return [name, v]
    }),
  )

  it('sets a strict Content-Security-Policy', () => {
    expect(csp['default-src']).toEqual(["'self'"])
    expect(csp['script-src']).toEqual(["'self'"])
    expect(csp['script-src']).not.toContain("'unsafe-inline'")
    expect(csp['script-src']).not.toContain("'unsafe-eval'")
    expect(csp['frame-ancestors']).toEqual(["'none'"])
    expect(csp['object-src']).toEqual(["'none'"])
    expect(csp['base-uri']).toEqual(["'self'"])
    expect(csp['form-action']).toEqual(["'self'"])
  })

  it('only allows connecting to self and Supabase', () => {
    expect(csp['connect-src']).toEqual(["'self'", 'https://*.supabase.co', 'wss://*.supabase.co'])
  })

  it('sets the other hardening headers', () => {
    expect(all['X-Content-Type-Options']).toBe('nosniff')
    expect(all['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(all['Permissions-Policy']).toContain('camera=()')
    expect(all['Permissions-Policy']).toContain('microphone=()')
    expect(all['Strict-Transport-Security']).toMatch(/max-age=\d{7,}/)
  })

  it('has no inline executable scripts, which the CSP would block', () => {
    for (const file of ['index.html', 'app.html']) {
      const html = readProjectFile(file)
      for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
        const attrs = m[1]
        if (/type="application\/ld\+json"/.test(attrs)) continue // data block, not executed
        expect(attrs, `${file} script`).toMatch(/\bsrc=/)
        expect(m[2].trim(), `${file} inline script body`).toBe('')
      }
    }
  })
})

describe('regression: routing and caching (landing/perf audit)', () => {
  it('rewrites app routes to the SPA shell', () => {
    expect(vercel.rewrites).toEqual([{ source: '/(login|boards|boards/.*|reset-password)', destination: '/app.html' }])
  })
  it('keeps app routes out of search results and uncached', () => {
    const h = headersFor('/(login|boards|boards/.*|reset-password)')
    expect(h['X-Robots-Tag']).toBe('noindex, nofollow')
    expect(h['Cache-Control']).toBe('no-cache')
  })
  it('caches hashed assets immutably and revalidates the landing page', () => {
    expect(headersFor('/assets/(.*)')['Cache-Control']).toBe('public, max-age=31536000, immutable')
    expect(headersFor('/')['Cache-Control']).toContain('must-revalidate')
  })
})

describe('regression: database schema (security audit)', () => {
  const sql = readProjectFile('supabase/schema.sql')
  it('enables row level security on both tables', () => {
    expect(sql).toMatch(/alter table public\.boards\s+enable row level security/)
    expect(sql).toMatch(/alter table public\.cards\s+enable row level security/)
  })
  it('enforces the same limits as the form inputs', () => {
    expect(sql).toContain('char_length(name) between 1 and 100')
    expect(sql).toContain('char_length(title) between 1 and 200')
    expect(sql).toContain('char_length(description) <= 2000')
    expect(sql).toContain("priority in ('High', 'Medium', 'Low')")
    expect(sql).toContain("column_id in ('backlog', 'todo', 'in-progress', 'done')")
  })
  it('only grants column-level updates', () => {
    expect(sql).toContain('grant  update (name) on public.boards to authenticated')
    expect(sql).toContain('grant  update (title, description, priority, due_date, column_id) on public.cards to authenticated')
  })
})

describe('regression: public landing page (landing/SEO audit)', () => {
  const doc = new DOMParser().parseFromString(readProjectFile('index.html'), 'text/html')

  it('is accessible at the document level', () => {
    expect(doc.documentElement.lang).toBe('en')
    expect(doc.title).toMatch(/FlowBoard/)
    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    expect(doc.querySelectorAll('main')).toHaveLength(1)
    expect(doc.querySelector('main')?.getAttribute('id')).toBe('main')
    expect(doc.querySelector('header')).not.toBeNull()
    expect(doc.querySelector('footer')).not.toBeNull()
    expect(doc.querySelector('nav[aria-label="Primary"]')).not.toBeNull()
    expect(doc.querySelector('nav[aria-label="Footer"]')).not.toBeNull()
    expect(doc.querySelector('a[href="#main"]')).not.toBeNull()
  })

  it('every aria-labelledby points at an existing element', () => {
    const refs = [...doc.querySelectorAll('[aria-labelledby]')]
    expect(refs.length).toBeGreaterThan(0)
    for (const el of refs) expect(doc.getElementById(el.getAttribute('aria-labelledby')!)).not.toBeNull()
  })

  it('has SEO and social metadata', () => {
    expect(doc.querySelector('link[rel="canonical"]')).not.toBeNull()
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')?.length).toBeGreaterThan(50)
    expect(doc.querySelector('meta[property="og:title"]')).not.toBeNull()
    expect(doc.querySelector('meta[property="og:image"]')).not.toBeNull()
    expect(doc.querySelector('meta[property="og:image:alt"]')).not.toBeNull()
  })

  it('has valid JSON-LD structured data', () => {
    const blocks = [...doc.querySelectorAll('script[type="application/ld+json"]')]
    expect(blocks.length).toBeGreaterThan(0)
    for (const b of blocks) expect(() => JSON.parse(b.textContent ?? '')).not.toThrow()
  })

  it('calls to action lead to /login', () => {
    expect(doc.querySelector('main a[href="/login"]')).not.toBeNull()
  })
})

describe('regression: app shell and crawl rules (landing/SEO audit)', () => {
  it('keeps the app shell out of search indexes', () => {
    const doc = new DOMParser().parseFromString(readProjectFile('app.html'), 'text/html')
    expect(doc.documentElement.lang).toBe('en')
    expect(doc.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow')
    expect(doc.getElementById('root')).not.toBeNull()
  })
  it('robots.txt blocks private routes', () => {
    const robots = readProjectFile('public/robots.txt')
    for (const p of ['/boards', '/login', '/reset-password']) expect(robots).toContain(`Disallow: ${p}`)
  })
  it('theme script lives in an external file (CSP-safe)', () => {
    expect(readProjectFile('public/theme-init.js')).toContain('flowboard.theme')
  })
})
