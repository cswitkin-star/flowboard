import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signInWithOtp: vi.fn(),
      signUp: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
    },
  },
}))

import { supabase } from '../../supabase'
import Auth from './Auth'
import ResetPassword from './ResetPassword'

const auth = vi.mocked(supabase.auth, true)

beforeEach(() => {
  auth.signInWithPassword.mockResolvedValue({ data: {}, error: null } as never)
  auth.signInWithOtp.mockResolvedValue({ data: {}, error: null } as never)
  auth.signUp.mockResolvedValue({ data: { session: null }, error: null } as never)
  auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null } as never)
  auth.updateUser.mockResolvedValue({ data: {}, error: null } as never)
})

const renderAuth = () => render(<MemoryRouter><Auth /></MemoryRouter>)

async function fill(user: ReturnType<typeof userEvent.setup>, password?: string) {
  await user.type(screen.getByLabelText('Email Address'), 'a@b.co')
  if (password) await user.type(screen.getByLabelText('Password'), password)
}

describe('Auth', () => {
  it('signs in with email and password', async () => {
    const user = userEvent.setup()
    renderAuth()
    await fill(user, 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@b.co', password: 'password123' })
  })

  it('has a page title and a single h1', () => {
    renderAuth()
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in to FlowBoard' })).toBeInTheDocument()
    expect(document.title).toBe('Sign in – Flowboard')
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('magic link mode hides the password field and confirms by status message', async () => {
    const user = userEvent.setup()
    renderAuth()
    await user.click(screen.getByRole('radio', { name: 'Magic link' }))
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    await fill(user)
    await user.click(screen.getByRole('button', { name: 'Send magic link' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Check your email for a sign-in link.')
  })

  it('sign up asks to confirm by email', async () => {
    const user = userEvent.setup()
    renderAuth()
    await user.click(screen.getByRole('radio', { name: 'Sign up' }))
    await fill(user, 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText('Check your email for a confirmation link, then sign in.')).toBeInTheDocument()
  })

  it('forgot password flow does not reveal whether the account exists', async () => {
    const user = userEvent.setup()
    renderAuth()
    await user.click(screen.getByRole('button', { name: 'Forgot password?' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Reset your FlowBoard password' })).toBeInTheDocument()
    expect(document.title).toBe('Reset password – Flowboard')
    await fill(user)
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))
    expect(await screen.findByText('If that email has an account, a reset link is on its way.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to sign in' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in to FlowBoard' })).toBeInTheDocument()
  })

  it('shows a returned auth error as an alert', async () => {
    auth.signInWithPassword.mockResolvedValue({ data: {}, error: { message: 'Invalid login credentials' } } as never)
    const user = userEvent.setup()
    renderAuth()
    await fill(user, 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials')
  })
})

describe('regression: password rules (security audit)', () => {
  it('requires at least 8 characters on sign in and sign up', async () => {
    const user = userEvent.setup()
    renderAuth()
    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '8')
    expect(screen.getByLabelText('Password')).toBeRequired()
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password')
    await user.click(screen.getByRole('radio', { name: 'Sign up' }))
    expect(screen.getByLabelText('Password')).toHaveAttribute('minlength', '8')
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Use at least 8 characters.')
  })

  // Note: jsdom doesn't enforce minLength on submit (browsers do), so we assert the attribute that drives it.

  it('reset-password form also enforces 8 characters', () => {
    render(<MemoryRouter><ResetPassword /></MemoryRouter>)
    const input = screen.getByLabelText('New password')
    expect(input).toHaveAttribute('minlength', '8')
    expect(input).toBeRequired()
    expect(input).toHaveAccessibleDescription('Use at least 8 characters.')
    expect(document.title).toBe('Choose a new password – Flowboard')
  })
})

describe('regression: network failures never leave the form stuck (UX audit)', () => {
  it('shows a friendly message and re-enables the button', async () => {
    auth.signInWithPassword.mockRejectedValue(new TypeError('Failed to fetch'))
    const user = userEvent.setup()
    renderAuth()
    await fill(user, 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the server. Check your connection and try again.")
    expect(screen.queryByText(/Failed to fetch/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  it('shows a busy label while signing in', async () => {
    let finish!: (v: never) => void
    auth.signInWithPassword.mockReturnValue(new Promise((r) => { finish = r }) as never)
    const user = userEvent.setup()
    renderAuth()
    await fill(user, 'password123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled()
    finish({ data: {}, error: null } as never)
  })
})

describe('reset password', () => {
  it('shows a returned error', async () => {
    auth.updateUser.mockResolvedValue({ data: {}, error: { message: 'Too weak' } } as never)
    const user = userEvent.setup()
    render(<MemoryRouter><ResetPassword /></MemoryRouter>)
    await user.type(screen.getByLabelText('New password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Too weak')
  })
})
