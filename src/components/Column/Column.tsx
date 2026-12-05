import { useState } from 'react'
import { EmptyState, Icon, Pill } from '../../ui'
import type { CardData, ColumnId } from '../../types'
import Card from '../Card/Card'
import styles from './Column.module.css'

interface Props {
  id: ColumnId
  label: string
  cards: CardData[]
  draggingId: string | null
  onAdd: (column: ColumnId) => void
  onOpen: (card: CardData) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
  onDrop: (column: ColumnId) => void
  onMove: (card: CardData, direction: -1 | 1) => void
}

export default function Column({ id, label, cards, draggingId, onAdd, onOpen, onDragStart, onDragEnd, onDrop, onMove }: Props) {
  const [over, setOver] = useState(false)

  return (
    <section
      className={styles.column}
      data-over={over || undefined}
      aria-label={label}
      onDragOver={(e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onDrop(id)
      }}
    >
      <div className={styles.header}>
        <h2 className={styles.title}>{label}</h2>
        <Pill>{cards.length}<span className="sr-only"> {cards.length === 1 ? 'card' : 'cards'}</span></Pill>
      </div>
      {cards.length === 0 ? (
        <div className={styles.cards}>
          <EmptyState>Drop a card here or add one below</EmptyState>
        </div>
      ) : (
        <ul className={styles.cards}>
          {cards.map((c) => (
            <li key={c.id} className={styles.item}>
              <Card card={c} dragging={draggingId === c.id} onOpen={onOpen} onDragStart={onDragStart} onDragEnd={onDragEnd} onMove={onMove} />
            </li>
          ))}
        </ul>
      )}
      <button type="button" className={styles.add} data-add={id} onClick={() => onAdd(id)}>
        <Icon name="plus-16" />
        Add card
      </button>
    </section>
  )
}
