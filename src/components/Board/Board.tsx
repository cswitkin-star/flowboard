import { useEffect, useState } from 'react'
import { COLUMNS, type CardData, type ColumnId } from '../../types'
import { deleteCard, fetchCards, insertCard, updateCard } from '../../supabase'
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
  const [modal, setModal] = useState<ModalState>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchCards(boardId)
      .then((c) => active && setCards(c))
      .catch((e: Error) => active && setError(`Could not load cards: ${e.message}`))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [boardId])

  // Optimistic update: apply locally, persist, and roll back to `previous` on failure.
  const persist = async (previous: CardData[], op: Promise<void>, failMsg: string) => {
    setError(null)
    try {
      await op
    } catch (e) {
      setCards(previous)
      setError(`${failMsg}: ${(e as Error).message}`)
    }
  }

  const save = (draft: CardDraft) => {
    if (!modal) return
    const previous = cards
    if (modal.card) {
      const id = modal.card.id
      setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...draft } : c)))
      void persist(previous, updateCard(id, draft), 'Could not save changes')
    } else {
      const card: CardData = { ...draft, id: crypto.randomUUID(), boardId }
      setCards((cs) => [...cs, card])
      void persist(previous, insertCard(card), 'Could not create card')
    }
    setModal(null)
  }

  const remove = () => {
    if (!modal?.card) return
    const id = modal.card.id
    const previous = cards
    setCards((cs) => cs.filter((c) => c.id !== id))
    setModal(null)
    void persist(previous, deleteCard(id), 'Could not delete card')
  }

  const drop = (column: ColumnId) => {
    const id = draggingId
    setDraggingId(null)
    const card = cards.find((c) => c.id === id)
    if (!id || !card || card.column === column) return
    const previous = cards
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, column } : c)))
    void persist(previous, updateCard(id, { column }), 'Could not move card')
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
        <p className={styles.loading}>Loading board…</p>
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
            />
          ))}
        </div>
      )}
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
