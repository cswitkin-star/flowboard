import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeBoard } from '../test/factories'

vi.mock('../supabase', () => ({ fetchBoards: vi.fn(), createBoard: vi.fn() }))

import { createBoard, fetchBoards } from '../supabase'
import BoardsPage from './BoardsPage'

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/boards']}>
      <Routes>
        <Route path="/boards" element={<BoardsPage />} />
        <Route path="/boards/:id" element={<p>Opened board</p>} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  vi.mocked(fetchBoards).mockResolvedValue([makeBoard({ name: 'Roadmap' })])
})

describe('BoardsPage', () => {
  it('lists boards as links', async () => {
    renderPage()
    expect(await screen.findByRole('link', { name: /Roadmap/ })).toHaveAttribute('href', '/boards/board-1')
  })

  it('shows an empty state', async () => {
    vi.mocked(fetchBoards).mockResolvedValue([])
    renderPage()
    expect(await screen.findByText('No boards yet. Create your first one.')).toBeInTheDocument()
  })

  it('creates a trimmed board and opens it', async () => {
    vi.mocked(createBoard).mockResolvedValue(makeBoard({ id: 'new-1', name: 'Fresh' }))
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.type(screen.getByLabelText(/Board name/), '  Fresh ')
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(createBoard).toHaveBeenCalledWith('Fresh')
    expect(await screen.findByText('Opened board')).toBeInTheDocument()
  })
})

describe('regression: UX audit', () => {
  it('rejects a blank board name with an inline message', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.type(screen.getByLabelText(/Board name/), '   ')
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(screen.getByText('Give the board a name.')).toHaveAttribute('role', 'alert')
    expect(screen.getByLabelText(/Board name/)).toHaveFocus()
    expect(createBoard).not.toHaveBeenCalled()
  })

  it('shows a friendly message (not the raw error) when creating fails', async () => {
    vi.mocked(createBoard).mockRejectedValue(new Error('pg: secret detail'))
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.type(screen.getByLabelText(/Board name/), 'X')
    await user.click(screen.getByRole('button', { name: 'Create' }))
    expect(await screen.findByText("Couldn't create the board. Please try again.")).toBeInTheDocument()
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create' })).toBeEnabled()
    expect(screen.getByLabelText(/Board name/)).toHaveValue('X')
  })

  it('shows a retryable error when loading fails, then recovers', async () => {
    vi.mocked(fetchBoards).mockRejectedValueOnce(new Error('network down'))
    const user = userEvent.setup()
    renderPage()
    expect(await screen.findByText("Couldn't load your boards. Check your connection and try again.")).toBeInTheDocument()
    expect(screen.queryByText(/network down/)).not.toBeInTheDocument()
    expect(screen.queryByText('No boards yet. Create your first one.')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('link', { name: /Roadmap/ })).toBeInTheDocument()
    expect(fetchBoards).toHaveBeenCalledTimes(2)
  })

  it('asks no confirmation when closing an empty create dialog', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: 'New Board' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
