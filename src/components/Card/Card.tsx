import { Pill } from '../../ui'
import { formatDueDate } from '../../format'
import type { CardData } from '../../types'
import styles from './Card.module.css'

interface Props {
  card: CardData
  dragging: boolean
  onOpen: (card: CardData) => void
  onDragStart: (id: string) => void
  onDragEnd: () => void
}

export default function Card({ card, dragging, onOpen, onDragStart, onDragEnd }: Props) {
  return (
    <div
      className={styles.card}
      data-dragging={dragging || undefined}
      role="button"
      tabIndex={0}
      draggable
      onClick={() => onOpen(card)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(card)
        }
      }}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', card.id)
        onDragStart(card.id)
      }}
      onDragEnd={onDragEnd}
    >
      <p className={styles.title}>{card.title}</p>
      {(card.priority || card.dueDate) && (
        <div className={styles.meta}>
          <Pill tone={card.priority.toLowerCase() as 'high' | 'medium' | 'low'}>{card.priority}</Pill>
          {card.dueDate && <span className={styles.due}>{formatDueDate(card.dueDate)}</span>}
        </div>
      )}
    </div>
  )
}
