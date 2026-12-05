import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Board from '../components/Board/Board'
import BoardBar from '../components/Board/BoardBar'
import { fetchBoard } from '../supabase'
import { COLUMNS, type Board as BoardType } from '../types'

export default function BoardPage() {
  const { boardId = '' } = useParams()
  const [board, setBoard] = useState<BoardType | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading')

  useEffect(() => {
    let active = true
    setState('loading')
    fetchBoard(boardId)
      .then((b) => {
        if (!active) return
        setBoard(b)
        setState(b ? 'ready' : 'missing')
      })
      .catch(() => active && setState('missing'))
    return () => {
      active = false
    }
  }, [boardId])

  if (state === 'missing')
    return (
      <main style={{ padding: 'var(--space-6) var(--page-gutter)' }}>
        <p>Board not found. <Link to="/" style={{ color: 'var(--color-primary)' }}>Back to My Boards</Link></p>
      </main>
    )

  return (
    <>
      <BoardBar name={board?.name ?? '…'} columns={COLUMNS.length} />
      {state === 'ready' && <Board boardId={boardId} />}
    </>
  )
}
