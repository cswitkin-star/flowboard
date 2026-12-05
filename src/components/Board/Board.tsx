import { useCallback, useEffect, useState } from 'react'
import { COLUMNS, type CardData, type ColumnId } from '../../types'
import { deleteCard, fetchCards, insertCard, updateCard } from '../../supabase'
import { Button } from '../../ui'
import Column from '../Column/Column'
import CardModal, { type CardDraft } from '../CardModal/CardModal'
import styles from './Board.module.css'

type ModalState = { card: CardData | null; column: ColumnId } | null

interface Props {
  boardId: string
}

export default function Board({ boardId }: Props) {
  const [cards, setCards] = useState<CardData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [modal, setModal] = useState<ModalState>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError(null)
    fetchCards(boardId)
      .then((c) => active && setCards(c))
      .catch((e: Error) => {
        console.error('fetchCards failed', e)
        if (active) setLoadError('Check your connection and try again.')
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [boardId, attempt])

  // Optimistic update: apply locally, persist, and roll back to `previous` on failure.
  const persist = async (previous: CardData[], op: Promise<void>, failMsg: string) => {
    setError(null)
    try {
      await op
    } catch (e) {
      setCards(previous)
      console.error(failMsg, e)
      setError(`${failMsg}. Please try again.`)
    }
  }

  // Saves from the modal wait for the server: on failure the error is rethrown so the
  // modal stays open with the user's draft intact, instead of closing and losing it.
  const save = useCallback(
    async (draft: CardDraft) => {
      if (!modal) return
      setError(null)
      if (modal.card) {
        const id = modal.card.id
        await updateCard(id, draft)
        setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...draft } : c)))
      } else {
        const card: CardData = { ...draft, id: crypto.randomUUID(), boardId }
        await insertCard(card)
        setCards((cs) => [...cs, card])
      }
      setModal(null)
    },
    [modal, boardId],
  )

  const remove = () => {
    if (!modal?.card) return
    const id = modal.card.id
    const previous = cards
    const column = modal.card.column
    setCards((cs) => cs.filter((c) => c.id !== id))
    setModal(null)
    setAnnouncement('Card deleted')
    // The deleted card held focus; send it somewhere sensible instead of losing it.
    setTimeout(() => document.querySelector<HTMLElement>(`[data-add="${column}"]`)?.focus(), 0)
    void persist(previous, deleteCard(id), 'Could not delete card')
  }

  const moveTo = (id: string, column: ColumnId) => {
    const card = cards.find((c) => c.id === id)
    if (!card || card.column === column) return
    const previous = cards
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, column } : c)))
    setAnnouncement(`Moved "${card.title}" to ${COLUMNS.find((c) => c.id === column)?.label ?? column}`)
    void persist(previous, updateCard(id, { column }), 'Could not move card')
  }

  const drop = (column: ColumnId) => {
    const id = draggingId
    setDraggingId(null)
    if (id) moveTo(id, column)
  }

  // Keyboard alternative to drag-and-drop (WCAG 2.1.1 / 2.5.7): Shift+Left/Right on a focused card.
  const moveByKey = (card: CardData, direction: -1 | 1) => {
    const target = COLUMNS[COLUMNS.findIndex((c) => c.id === card.column) + direction]
    if (!target) return
    moveTo(card.id, target.id)
    // The card re-mounts in its new column, so put focus back on it.
    setTimeout(() => document.querySelector<HTMLElement>(`[data-card-id="${card.id}"]`)?.focus(), 0)
  }

  return (
    <>
      {error && (
        <div className={styles.error} role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">✕</button>
        </div>
      )}
      {loading ? (
        <p className={styles.loading} role="status">Loading board…</p>
      ) : loadError ? (
        <div className={styles.loadError} role="alert">
          <p>Couldn't load the cards on this board. {loadError}</p>
          <Button variant="ghost" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
        </div>
      ) : (
        <div className={styles.columns}>
          {COLUMNS.map((col) => (
            <Column
              key={col.id}
              id={col.id}
              label={col.label}
              cards={cards.filter((c) => c.column === col.id)}
              draggingId={draggingId}
              onAdd={(column) => setModal({ card: null, column })}
              onOpen={(card) => setModal({ card, column: card.column })}
              onDragStart={setDraggingId}
              onDragEnd={() => setDraggingId(null)}
              onDrop={drop}
              onMove={moveByKey}
            />
          ))}
        </div>
      )}
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      {modal && (
        <CardModal
          card={modal.card}
          defaultColumn={modal.column}
          onSave={save}
          onDelete={modal.card ? remove : undefined}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
