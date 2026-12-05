import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeBoard } from './test/factories'

type AuthCb = (event: string, session: unknown) => void
let authCb: AuthCb = () => {}
const unsubscribe = vi.fn()

vi.mock('./supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(),
      signOut: vi.fn(),
      signInWithPassword: vi.fn(),
    },
  },
  fetchBoards: vi.fn(),
  fetchBoard: vi.fn(),
  fetchCards: vi.fn(),
  createBoard: vi.fn(),
}))

import App from './App'
import { fetchBoard, fetchBoards, fetchCards, supabase } from './supabase'

const session = { user: { email: 'cat@example.com' } }

function renderApp(path: string, signedIn: boolean) {
  vi.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: signedIn ? session : null } } as never)
  vi.mocked(supabase.auth.onAuthStateChange).mockImplementation(((cb: AuthCb) => {
    authCb = cb
    return { data: { subscription: { unsubscribe } } }
  }) as never)
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

beforeEach(() => {
  vi.mocked(fetchBoards).mockResolvedValue([makeBoard()])
  vi.mocked(fetchBoard).mockResolvedValue(makeBoard())
  vi.mocked(fetchCards).mockResolvedValue([])
})

describe('routing gate', () => {
  it('shows a loading status until the session resolves', async () => {
    renderApp('/boards', false)
    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(await screen.findByRole('heading', { name: 'Sign in to FlowBoard' })).toBeInTheDocument()
  })

  it.each(['/boards', '/boards/board-1', '/anything'])('sends signed-out visitors from %s to /login', async (path) => {
    renderApp(path, false)
    expect(await screen.findByRole('heading', { name: 'Sign in to FlowBoard' })).toBeInTheDocument()
  })

  it.each(['/login', '/nonsense'])('sends signed-in users from %s to My Boards', async (path) => {
    renderApp(path, true)
    expect(await screen.findByRole('heading', { name: 'My Boards' })).toBeInTheDocument()
    expect(await screen.findByText('Roadmap')).toBeInTheDocument()
  })

  it('moves to the reset form on a PASSWORD_RECOVERY event', async () => {
    renderApp('/boards', true)
    await screen.findByRole('heading', { name: 'My Boards' })
    act(() => authCb('PASSWORD_RECOVERY', session))
    expect(await screen.findByRole('heading', { name: 'Choose a new password' })).toBeInTheDocument()
  })

  it('unsubscribes from auth changes on unmount', async () => {
    const { unmount } = renderApp('/login', false)
    await screen.findByRole('heading', { name: 'Sign in to FlowBoard' })
    unmount()
    expect(unsubscribe).toHaveBeenCalled()
  })
})

describe('regression: accessibility of the app shell (a11y audit)', () => {
  it('has a skip link that moves focus to <main>', async () => {
    const user = userEvent.setup()
    renderApp('/boards', true)
    await screen.findByRole('heading', { name: 'My Boards' })
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveAttribute('href', '#main')
    await user.click(skip)
    expect(screen.getByRole('main')).toHaveFocus()
  })

  it('has a labelled primary nav and exactly one main landmark', async () => {
    renderApp('/boards', true)
    await screen.findByRole('heading', { name: 'My Boards' })
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getByText('Signed in as cat@example.com')).toBeInTheDocument()
  })

  it('moves focus to the new page heading after navigating', async () => {
    const user = userEvent.setup()
    renderApp('/boards', true)
    await user.click(await screen.findByRole('link', { name: /Roadmap/ }))
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Roadmap' })
    await waitFor(() => expect(h1).toHaveFocus())
  })

  it('sets a distinct document title per page', async () => {
    renderApp('/boards', true)
    await screen.findByRole('heading', { name: 'My Boards' })
    expect(document.title).toBe('My Boards – Flowboard')
  })

  it('theme toggle exposes pressed state, persists and sets data-theme', async () => {
    const user = userEvent.setup()
    renderApp('/boards', true)
    const toggle = await screen.findByRole('button', { name: 'Dark mode' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem('flowboard.theme')).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('Sign out calls supabase', async () => {
    const user = userEvent.setup()
    renderApp('/boards', true)
    await user.click(await screen.findByRole('button', { name: 'Sign out' }))
    expect(supabase.auth.signOut).toHaveBeenCalled()
  })
})

describe('regression: board screen states (UX audit)', () => {
  it('distinguishes a missing board from a load error', async () => {
    vi.mocked(fetchBoard).mockResolvedValue(null)
    renderApp('/boards/nope', true)
    expect(await screen.findByText(/Board not found\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to My Boards' })).toHaveAttribute('href', '/boards')
    expect(document.title).toBe('Board not found – Flowboard')
  })

  it('shows a retryable error when loading the board fails, then recovers', async () => {
    vi.mocked(fetchBoard).mockRejectedValueOnce(new Error('network'))
    const user = userEvent.setup()
    renderApp('/boards/board-1', true)
    expect(await screen.findByText("Couldn't load this board. Check your connection and try again.")).toBeInTheDocument()
    expect(screen.queryByText(/Board not found/)).not.toBeInTheDocument()
    expect(document.title).toBe('Error – Flowboard')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Roadmap' })).toBeInTheDocument()
    expect(fetchBoard).toHaveBeenCalledTimes(2)
  })

  it('shows a retryable error when the cards fail to load, then recovers', async () => {
    vi.mocked(fetchCards).mockRejectedValueOnce(new Error('network'))
    const user = userEvent.setup()
    renderApp('/boards/board-1', true)
    expect(await screen.findByText(/Couldn't load the cards on this board\. Check your connection and try again\./)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('region', { name: 'Backlog' })).toBeInTheDocument()
    expect(fetchCards).toHaveBeenCalledTimes(2)
  })

  it('board bar links back to the boards list', async () => {
    renderApp('/boards/board-1', true)
    expect(await screen.findByRole('link', { name: 'Boards' })).toHaveAttribute('href', '/boards')
    expect(screen.getByText('4 columns')).toBeInTheDocument()
  })
})
