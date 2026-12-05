import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'
import { cleanup, configure } from '@testing-library/react'

// Lazy-loaded routes compile on first import, which can exceed the 1s default on a cold run.
configure({ asyncUtilTimeout: 5000 })

// Node's own experimental global `localStorage` can shadow jsdom's (and be unusable),
// so install a plain in-memory Storage that behaves the same on every Node version.
const memoryStorage = (): Storage => {
  let data: Record<string, string> = {}
  return {
    get length() { return Object.keys(data).length },
    clear: () => { data = {} },
    getItem: (k) => (k in data ? data[k] : null),
    key: (i) => Object.keys(data)[i] ?? null,
    removeItem: (k) => { delete data[k] },
    setItem: (k, v) => { data[k] = String(v) },
  }
}
Object.defineProperty(window, 'localStorage', { value: memoryStorage(), configurable: true })
Object.defineProperty(globalThis, 'localStorage', { value: window.localStorage, configurable: true })

// jsdom has no matchMedia (used by useTheme).
beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  })
  // Failure paths log on purpose; keep test output readable.
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.title = ''
})
