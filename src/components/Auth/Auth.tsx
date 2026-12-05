import { useState, type FormEvent } from 'react'
import { Button, Field, Input, Logo, SegmentedControl, Surface } from '../../ui'
import { supabase } from '../../supabase'
import { useDocumentTitle } from '../../useDocumentTitle'
import styles from './Auth.module.css'

type Mode = 'password' | 'magic' | 'signup'

const TABS: { value: Mode; label: string }[] = [
  { value: 'password', label: 'Password' },
  { value: 'magic', label: 'Magic link' },
  { value: 'signup', label: 'Sign up' },
]

export default function Auth() {
  const [mode, setMode] = useState<Mode>('password')
  const [forgot, setForgot] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  const origin = window.location.origin
  useDocumentTitle(forgot ? 'Reset password' : 'Sign in')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    const fail = (m: string) => setMessage({ text: m, error: true })
    const info = (m: string) => setMessage({ text: m, error: false })

    try {
      if (forgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` })
        if (error) fail(error.message)
        else info('If that email has an account, a reset link is on its way.')
      } else if (mode === 'password') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) fail(error.message)
      } else if (mode === 'magic') {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${origin}/login` } })
        if (error) fail(error.message)
        else info('Check your email for a sign-in link.')
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/login` } })
        if (error) fail(error.message)
        else if (!data.session) info('Check your email for a confirmation link, then sign in.')
      }
    } catch {
      fail("Couldn't reach the server. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  const needsPassword = !forgot && mode !== 'magic'
  const busyLabel = forgot ? 'Sending…' : mode === 'password' ? 'Signing in…' : mode === 'magic' ? 'Sending…' : 'Creating account…'
  const submitLabel = forgot ? 'Send reset link' : mode === 'password' ? 'Sign in' : mode === 'magic' ? 'Send magic link' : 'Create account'

  return (
    <main id="main" tabIndex={-1} className={styles.page}>
      <div className={styles.brand}>
        <Logo size="lg" />
        <h1 className={styles.name}>{forgot ? 'Reset your FlowBoard password' : 'Sign in to FlowBoard'}</h1>
        <p className={styles.tagline}>{forgot ? 'We will email you a reset link' : 'Manage your kanban boards'}</p>
      </div>
      <Surface elevated className={styles.card}>
        <SegmentedControl
          label="Sign-in method"
          options={TABS}
          value={mode}
          onChange={(m) => {
            setMode(m)
            setForgot(false)
            setMessage(null)
          }}
        />
        <form className={styles.form} onSubmit={submit}>
          <Field label="Email Address">
            {(id) => <Input id={id} type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          {needsPassword && (
            <Field label="Password" hint={mode === 'signup' ? 'Use at least 8 characters.' : undefined}>
              {(id, a11y) => (
                <Input
                  id={id}
                  {...a11y}
                  type="password"
                  required
                  minLength={8}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              )}
            </Field>
          )}
          {mode === 'password' && (
            <div className={styles.forgot}>
              <Button variant="text" className={styles.linkBtn} onClick={() => { setForgot(!forgot); setMessage(null) }}>
                {forgot ? 'Back to sign in' : 'Forgot password?'}
              </Button>
            </div>
          )}
          {message && (
            <p className={message.error ? styles.error : styles.info} role={message.error ? 'alert' : 'status'}>
              {message.text}
            </p>
          )}
          <Button type="submit" block disabled={busy}>{busy ? busyLabel : submitLabel}</Button>
        </form>
      </Surface>
      <p className={styles.tagline}>
        <a href="/" style={{ color: 'var(--color-primary)' }}>Back to the FlowBoard home page</a>
      </p>
    </main>
  )
}
