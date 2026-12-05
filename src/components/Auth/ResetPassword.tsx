import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Field, Input, Logo, Surface } from '../../ui'
import { supabase } from '../../supabase'
import { useDocumentTitle } from '../../useDocumentTitle'
import styles from './Auth.module.css'

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  useDocumentTitle('Choose a new password')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) setError(error.message)
    else navigate('/boards', { replace: true })
  }

  return (
    <main id="main" tabIndex={-1} className={styles.page}>
      <div className={styles.brand}>
        <Logo size="lg" />
        <h1 className={styles.name}>Choose a new password</h1>
      </div>
      <Surface elevated className={styles.card}>
        <form className={styles.form} onSubmit={submit}>
          <Field label="New password" hint="Use at least 8 characters.">
            {(id, a11y) => <Input id={id} {...a11y} type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <Button type="submit" block disabled={busy}>Update password</Button>
        </form>
      </Surface>
    </main>
  )
}
