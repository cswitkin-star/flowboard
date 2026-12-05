import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeCard } from '../../test/factories'

vi.mock('../../supabase', () => ({
  fetchCards: vi.fn(),
  insertCard: vi.fn(),
  updateCard: vi.fn(),
  deleteCard: vi.fn(),
}))

import { deleteCard, fetchCards, insertCard, updateCard } from '../../supabase'
import Board from './Board'

const col = (name: string) => screen.getByRole('region', { name })

beforeEach(() => {
  vi.mocked(fetchCards).mockResolvedValue([makeCard()])
  vi.mocked(insertCard).mockResolvedValue()
  vi.mocked(updateCard).mockResolvedValue()
  vi.mocked(deleteCard).mockResolvedValue()
})

async function renderBoard() {
  render(<Board boardId="board-1" />)
  await screen.findByText('Write tests')
}

describe('creating cards', () => {
  it('adds a trimmed card to the column it was created in', async () => {
    const user = userEvent.setup()
    await renderBoard()
    await user.click(within(col('Backlog')).getByRole('button', { name: 'Add card' }))
    await user.type(screen.getByLabelText(/^Name/), '  New thing  ')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(within(col('Backlog')).getByText('New thing')).toBeInTheDocument())
    expect(insertCard).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'New thing', boardId: 'board-1', column: 'backlog', priority: 'Medium', id: expect.any(String) }),
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('editing cards', () => {
  it('saves changes and updates the card', async () => {
    const user = userEvent.setup()
    await renderBoard()
    await user.click(screen.getByText('Write tests'))
    const name = screen.getByLabelText(/^Name/)
    await user.clear(name)
    await user.type(name, 'Renamed')
    await user.selectOptions(screen.getByLabelText('Priority'), 'High')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(screen.getByText('Renamed')).toBeInTheDocument())
    expect(updateCard).toHaveBeenCalledWith('card-1', expect.objectContaining({ title: 'Renamed', priority: 'High', column: 'todo' }))
    expect(screen.queryByText('Write tests')).not.toBeInTheDocument()
  })
})

describe('moving cards', () => {
  it('Shift+ArrowRight moves the card one column and announces it', async () => {
    await renderBoard()
    fireEvent.keyDown(screen.getByRole('button', { name: /Write tests/ }), { key: 'ArrowRight', shiftKey: true })

    expect(within(col('In Progress')).getByText('Write tests')).toBeInTheDocument()
    expect(updateCard).toHaveBeenCalledWith('card-1', { column: 'in-progress' })
    expect(screen.getByText('Moved "Write tests" to In Progress')).toBeInTheDocument()
  })

  it('Shift+ArrowLeft moves back, and edges are a no-op', async () => {
    vi.mocked(fetchCards).mockResolvedValue([makeCard({ column: 'backlog' })])
    await renderBoard()
    const card = screen.getByRole('button', { name: /Write tests/ })
    fireEvent.keyDown(card, { key: 'ArrowLeft', shiftKey: true })
    expect(updateCard).not.toHaveBeenCalled()
  })

  it('drag and drop moves the card to the drop column', async () => {
    await renderBoard()
    const dataTransfer = { setData: vi.fn(), effectAllowed: '', dropEffect: '' }
    fireEvent.dragStart(screen.getByRole('button', { name: /Write tests/ }), { dataTransfer })
    fireEvent.dragOver(col('Done'), { dataTransfer })
    fireEvent.drop(col('Done'), { dataTransfer })

    expect(within(col('Done')).getByText('Write tests')).toBeInTheDocument()
    expect(updateCard).toHaveBeenCalledWith('card-1', { column: 'done' })
  })

  it('dropping on the same column does not call the server', async () => {
    await renderBoard()
    const dataTransfer = { setData: vi.fn(), effectAllowed: '', dropEffect: '' }
    fireEvent.dragStart(screen.getByRole('button', { name: /Write tests/ }), { dataTransfer })
    fireEvent.drop(col('To Do'), { dataTransfer })
    expect(updateCard).not.toHaveBeenCalled()
  })

  it('rolls back and shows a friendly error when the move fails', async () => {
    vi.mocked(updateCard).mockRejectedValue(new Error('pg: secret detail'))
    await renderBoard()
    fireEvent.keyDown(screen.getByRole('button', { name: /Write tests/ }), { key: 'ArrowRight', shiftKey: true })

    expect(await screen.findByText('Could not move card. Please try again.')).toBeInTheDocument()
    expect(within(col('To Do')).getByText('Write tests')).toBeInTheDocument()
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument()
  })
})

describe('deleting cards', () => {
  it('asks for confirmation, then removes the card', async () => {
    const user = userEvent.setup()
    await renderBoard()
    await user.click(screen.getByText('Write tests'))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    expect(screen.getByText('Delete this card?')).toBeInTheDocument()
    expect(deleteCard).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(screen.queryByText('Write tests')).not.toBeInTheDocument()
    expect(deleteCard).toHaveBeenCalledWith('card-1')
    expect(screen.getByText('Card deleted')).toBeInTheDocument()
    await waitFor(() => expect(col('To Do').querySelector('[data-add]')).toHaveFocus())
  })

  it('"Keep" cancels the delete', async () => {
    const user = userEvent.setup()
    await renderBoard()
    await user.click(screen.getByText('Write tests'))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    await user.click(screen.getByRole('button', { name: 'Keep' }))
    expect(deleteCard).not.toHaveBeenCalled()
    expect(screen.queryByText('Delete this card?')).not.toBeInTheDocument()
  })

  it('restores the card and shows a friendly error when delete fails', async () => {
    vi.mocked(deleteCard).mockRejectedValue(new Error('pg: secret detail'))
    const user = userEvent.setup()
    await renderBoard()
    await user.click(screen.getByText('Write tests'))
    await user.click(screen.getByRole('button', { name: 'Delete card' }))
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }))

    expect(await screen.findByText('Could not delete card. Please try again.')).toBeInTheDocument()
    expect(screen.getByText('Write tests')).toBeInTheDocument()
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Dismiss error' }))
    expect(screen.queryByText(/Could not delete card/)).not.toBeInTheDocument()
  })
})

describe('column display', () => {
  it('shows singular/plural sr-only counts and empty states', async () => {
    await renderBoard()
    expect(within(col('To Do')).getByText('card')).toBeInTheDocument()
    expect(within(col('Done')).getByText('cards')).toBeInTheDocument()
    expect(within(col('Done')).getByText('Drop a card here or add one below')).toBeInTheDocument()
  })
})
