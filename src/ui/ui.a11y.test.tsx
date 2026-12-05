import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Field, Input, Modal, SegmentedControl } from '.'
import Icon from './Icon/Icon'

describe('regression: Field accessibility wiring (a11y audit)', () => {
  it('links label, hint and error to the control', () => {
    render(
      <Field label="Email" hint="We never share it" error="Required" required>
        {(id, a11y) => <Input id={id} {...a11y} />}
      </Field>,
    )
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-required', 'true')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('We never share it Required')
    expect(screen.getByText('Required')).toHaveAttribute('role', 'alert')
  })

  it('adds no invalid/required/describedby attributes when not needed', () => {
    render(<Field label="Plain">{(id, a11y) => <Input id={id} {...a11y} />}</Field>)
    const input = screen.getByLabelText('Plain')
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).not.toHaveAttribute('aria-required')
    expect(input).not.toHaveAttribute('aria-describedby')
  })
})

function Seg({ onChange = () => {} }: { onChange?: (v: string) => void }) {
  const [v, setV] = useState('a')
  return (
    <SegmentedControl
      label="Mode"
      value={v}
      onChange={(n) => { setV(n); onChange(n) }}
      options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }]}
    />
  )
}

describe('regression: SegmentedControl is a radio group with arrow keys (a11y audit)', () => {
  it('exposes radiogroup semantics and a roving tab stop', () => {
    render(<Seg />)
    expect(screen.getByRole('radiogroup', { name: 'Mode' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'A' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'A' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('radio', { name: 'B' })).toHaveAttribute('tabindex', '-1')
  })

  it('arrows move and wrap; Home/End jump; focus follows selection', async () => {
    const user = userEvent.setup()
    render(<Seg />)
    screen.getByRole('radio', { name: 'A' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'B' })).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'B' })).toHaveAttribute('aria-checked', 'true')
    await user.keyboard('{End}')
    expect(screen.getByRole('radio', { name: 'C' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'A' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'C' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('radio', { name: 'A' })).toHaveFocus()
  })
})

describe('Modal', () => {
  it('is a labelled modal dialog; Escape closes it', async () => {
    const onClose = vi.fn()
    render(<Modal title="Hello" onClose={onClose}><button>Inside</button></Modal>)
    expect(screen.getByRole('dialog', { name: 'Hello' })).toHaveAttribute('aria-modal', 'true')
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('traps Tab focus inside the dialog', async () => {
    const user = userEvent.setup()
    render(<Modal title="T" onClose={() => {}}><input aria-label="one" /><input aria-label="two" /></Modal>)
    const close = screen.getByRole('button', { name: 'Close' })
    screen.getByLabelText('two').focus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(screen.getByLabelText('two')).toHaveFocus()
  })

  it('restores focus to the opener and the page scroll on close', () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const { unmount } = render(<Modal title="T" onClose={() => {}}><input aria-label="x" /></Modal>)
    expect(screen.getByLabelText('x')).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(opener).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
    opener.remove()
  })

  it('regression: re-rendering with a new onClose does not steal focus while typing (UX audit)', async () => {
    const user = userEvent.setup()
    function Host() {
      const [text, setText] = useState('')
      return (
        <Modal title="T" onClose={() => setText('')}>
          <input aria-label="first" />
          <input aria-label="second" value={text} onChange={(e) => setText(e.target.value)} />
        </Modal>
      )
    }
    render(<Host />)
    await user.click(screen.getByLabelText('second'))
    await user.keyboard('abc')
    expect(screen.getByLabelText('second')).toHaveValue('abc')
    expect(screen.getByLabelText('second')).toHaveFocus()
  })
})

describe('regression: icons are decorative inline SVGs (icons audit)', () => {
  it.each(['logo-20', 'logo-24', 'plus-16', 'plus-18', 'upload-24', 'close'] as const)('%s is hidden from assistive tech', (name) => {
    const { container } = render(<Icon name={name} />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
    expect(svg).toHaveAttribute('stroke', 'currentColor')
  })
})
