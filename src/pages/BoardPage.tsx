import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Board from '../components/Board/Board'
import BoardBar from '../components/Board/BoardBar'
import { Button } from '../ui'
import { fetchBoard } from '../supabase'
import { useDocumentTitle } from '../useDocumentTitle'
import { COLUMNS, type Board as BoardType } from '../types'

export default function BoardPage() {
  const { boardId = '' } = useParams()
  const [board, setBoard] = useState<BoardType | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  useDocumentTitle(state === 'missing' ? 'Board not found' : state === 'error' ? 'Error' : (board?.name ?? 'Board'))

  useEffect(() => {
    let active = true
    setState('loading')
    setBoard(null)
    fetchBoard(boardId)
      .then((b) => {
        if (!active) return
        setBoard(b)
        setState(b ? 'ready' : 'missing')
      })
      .catch(() => active && setState('error'))
    return () => {
      active = false
    }
  }, [boardId, attempt])

  if (state === 'error')
    return (
      <main id="main" tabIndex={-1} style={{ padding: 'var(--space-6) var(--page-gutter)', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
        <p style={{ margin: 0 }}>Couldn't load this board. Check your connection and try again.</p>
        <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
          <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
          <Link to="/boards" style={{ color: 'var(--color-primary)' }}>Back to My Boards</Link>
        </div>
      </main>
    )

  if (state === 'missing')
    return (
      <main id="main" tabIndex={-1} style={{ padding: 'var(--space-6) var(--page-gutter)' }}>
        <p>Board not found. <Link to="/boards" style={{ color: 'var(--color-primary)' }}>Back to My Boards</Link></p>
      </main>
    )

  return (
    <main id="main" tabIndex={-1}>
      <BoardBar name={board?.name ?? '…'} columns={COLUMNS.length} />
      {state === 'ready' && <Board boardId={boardId} />}
    </main>
  )
}
