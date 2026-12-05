import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Field, Input, Modal, Surface } from '../ui'
import { createBoard, fetchBoards } from '../supabase'
import { formatCreated } from '../format'
import { useDocumentTitle } from '../useDocumentTitle'
import type { Board } from '../types'
import styles from './BoardsPage.module.css'

function CreateBoardModal({ onClose, onCreated }: { onClose: () => void; onCreated: (b: Board) => void }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setNameError('Give the board a name.')
      e.currentTarget.querySelector('input')?.focus()
      return
    }
    setBusy(true)
    setError(null)
    try {
      onCreated(await createBoard(name.trim()))
    } catch (err) {
      console.error('createBoard failed', err)
      setError("Couldn't create the board. Please try again.")
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Create board"
      onClose={onClose}
      onSubmit={submit}
      footer={
        <>
          <span className={styles.modalError} role="alert">{error}</span>
          <div className={styles.modalActions}>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>Create</Button>
          </div>
        </>
      }
    >
      <Field label="Board name" required error={nameError}>
        {(id, a11y) => <Input id={id} {...a11y} maxLength={100} placeholder="e.g. Product Roadmap" value={name} onChange={(e) => { setName(e.target.value); setNameError(null); setError(null) }} />}
      </Field>
    </Modal>
  )
}

export default function BoardsPage() {
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  useDocumentTitle('My Boards')

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    fetchBoards()
      .then((b) => active && setBoards(b))
      .catch((e: Error) => {
        console.error('fetchBoards failed', e)
        if (active) setError("Couldn't load your boards. Check your connection and try again.")
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [attempt])

  return (
    <main id="main" tabIndex={-1} className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>My Boards</h1>
        <Button variant="accent" icon="plus-18" onClick={() => setCreating(true)}>New Board</Button>
      </div>
      {error && (
        <div role="alert">
          <p className={styles.error}>{error}</p>
          <Button variant="ghost" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
        </div>
      )}
      {loading ? (
        <p className={styles.muted} role="status">Loading boards…</p>
      ) : boards.length === 0 && !error ? (
        <p className={styles.muted}>No boards yet. Create your first one.</p>
      ) : (
        <ul className={styles.grid}>
          {boards.map((b) => (
            <li key={b.id}>
              <Link to={`/boards/${b.id}`} className={styles.tileLink}>
                <Surface className={styles.tile}>
                  <span className={styles.tileTitle}>{b.name}</span>
                  <span className={styles.tileDate}>{formatCreated(b.createdAt)}</span>
                </Surface>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {creating && (
        <CreateBoardModal
          onClose={() => setCreating(false)}
          onCreated={(b) => {
            setCreating(false)
            navigate(`/boards/${b.id}`)
          }}
        />
      )}
    </main>
  )
}
