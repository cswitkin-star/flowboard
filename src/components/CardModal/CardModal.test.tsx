import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { makeCard } from '../../test/factories'
import CardModal from './CardModal'

function setup(over: Partial<React.ComponentProps<typeof CardModal>> = {}) {
  const props = {
    card: makeCard({ title: 'Existing', description: 'Desc', dueDate: '2026-12-05' }),
    defaultColumn: 'todo' as const,
    onSave: vi.fn().mockResolvedValue(undefined),
    onDelete: vi.fn(),
    onClose: vi.fn(),
    ...over,
  }
  render(<CardModal {...props} />)
  return { ...props, user: userEvent.setup() }
}

describe('CardModal saving', () => {
  it('passes trimmed values and the chosen fields to onSave', async () => {
    const { user, onSave } = setup({ card: null })
    await user.type(screen.getByLabelText(/^Name/), '  Hello  ')
    await user.type(screen.getByLabelText('Description'), '  note ')
    await user.selectOptions(screen.getByLabelText('Priority'), 'Low')
    await user.selectOptions(screen.getByLabelText('Column'), 'done')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({ title: 'Hello', description: 'note', priority: 'Low', dueDate: '', column: 'done' })
  })

  it('shows Saving… and disables the button while saving', async () => {
    let finish!: () => void
    const onSave = vi.fn(() => new Promise<void>((r) => { finish = r }))
    const { user } = setup({ onSave })
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    finish()
  })
})

describe('regression: blank names (UX audit)', () => {
  it.each(['', '   '])('rejects a name of %j with an inline message and does not save', async (value) => {
    const { user, onSave } = setup({ card: null })
    if (value) await user.type(screen.getByLabelText(/^Name/), value)
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const input = screen.getByLabelText(/^Name/)
    expect(screen.getByText('Give the card a name.')).toHaveAttribute('role', 'alert')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Give the card a name.')
    expect(input).toHaveFocus()
    expect(onSave).not.toHaveBeenCalled()

    await user.type(input, 'x')
    expect(screen.queryByText('Give the card a name.')).not.toBeInTheDocument()
  })
})

describe('regression: failed save keeps the draft (UX audit)', () => {
  it('stays open, keeps edits, shows a friendly message and re-enables Save', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('pg: internal detail'))
    const { user, onClose } = setup({ onSave })
    const name = screen.getByLabelText(/^Name/)
    await user.clear(name)
    await user.type(name, 'My edit')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText("Couldn't save your changes. Your edits are still here, so try again.")).toBeInTheDocument()
    expect(screen.queryByText(/internal detail/)).not.toBeInTheDocument()
    expect(name).toHaveValue('My edit')
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('regression: unsaved edits are protected (UX audit)', () => {
  it('closes straight away when nothing changed', async () => {
    const { user, onClose } = setup()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Discard your changes?')).not.toBeInTheDocument()
  })

  it.each([
    ['Cancel', (u: ReturnType<typeof userEvent.setup>) => u.click(screen.getByRole('button', { name: 'Cancel' }))],
    ['Close (X)', (u: ReturnType<typeof userEvent.setup>) => u.click(screen.getByRole('button', { name: 'Close' }))],
    ['Escape', (u: ReturnType<typeof userEvent.setup>) => u.keyboard('{Escape}')],
  ])('asks before discarding dirty edits via %s', async (_label, close) => {
    const { user, onClose } = setup()
    await user.type(screen.getByLabelText(/^Name/), ' more')
    await close(user)

    expect(screen.getByText('Discard your changes?')).toHaveAttribute('role', 'alert')
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Keep editing' })).toHaveFocus()
  })

  it('Keep editing returns to the form; Discard closes', async () => {
    const { user, onClose } = setup()
    await user.type(screen.getByLabelText(/^Name/), ' more')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(screen.queryByText('Discard your changes?')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Existing more')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('reverting an edit makes the form clean again', async () => {
    const { user, onClose } = setup()
    const name = screen.getByLabelText(/^Name/)
    await user.type(name, 'x')
    await user.type(name, '{Backspace}')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalled()
  })
})

describe('delete confirmation', () => {
  it('only offers Delete for existing cards', () => {
    setup({ card: null, onDelete: undefined })
    expect(screen.queryByRole('button', { name: 'Delete card' })).not.toBeInTheDocument()
  })
})

describe('regression: input limits match the database schema (security audit)', () => {
  it('limits name and description lengths', () => {
    setup({ card: null })
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('maxlength', '200')
    expect(screen.getByLabelText('Description')).toHaveAttribute('maxlength', '2000')
  })
})
