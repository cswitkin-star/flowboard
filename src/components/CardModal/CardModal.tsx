import { useState, type FormEvent } from 'react'
import { Button, Field, Input, Modal, Select, Textarea } from '../../ui'
import { COLUMNS, PRIORITIES, type CardData, type ColumnId, type Priority } from '../../types'
import styles from './CardModal.module.css'

export interface CardDraft {
  title: string
  description: string
  priority: Priority
  dueDate: string
  column: ColumnId
}

interface Props {
  card: CardData | null
  defaultColumn: ColumnId
  onSave: (draft: CardDraft) => void
  onDelete?: () => void
  onClose: () => void
}

export default function CardModal({ card, defaultColumn, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(card?.title ?? '')
  const [description, setDescription] = useState(card?.description ?? '')
  const [priority, setPriority] = useState<Priority>(card?.priority ?? 'Medium')
  const [dueDate, setDueDate] = useState(card?.dueDate ?? '')
  const [column, setColumn] = useState<ColumnId>(card?.column ?? defaultColumn)
  const [confirming, setConfirming] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onSave({ title: title.trim(), description: description.trim(), priority, dueDate, column })
  }

  const footer = (
    <>
      {card && onDelete ? (
        confirming ? (
          <span className={styles.confirm}>
            <span>Delete this card?</span>
            <Button variant="danger-text" onClick={onDelete}>Yes, delete</Button>
            <Button variant="text" onClick={() => setConfirming(false)}>Keep</Button>
          </span>
        ) : (
          <Button variant="danger-text" className={styles.deleteBtn} onClick={() => setConfirming(true)}>Delete card</Button>
        )
      ) : (
        <span />
      )}
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button type="submit">Save</Button>
      </div>
    </>
  )

  return (
    <Modal title="Card" onClose={onClose} onSubmit={submit} footer={footer}>
      <Field label="Name">
        {(id) => <Input id={id} required maxLength={200} placeholder="Enter card name..." value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <Field label="Description" labelStyle="caps">
        {(id) => <Textarea id={id} maxLength={2000} placeholder="Add a description..." value={description} onChange={(e) => setDescription(e.target.value)} />}
      </Field>
      <div className={styles.row}>
        <Field label="Priority" labelStyle="caps">
          {(id) => (
            <Select id={id} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Due Date" labelStyle="caps">
          {(id) => <Input id={id} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
        </Field>
      </div>
      <Field label="Column" labelStyle="caps">
        {(id) => (
          <Select id={id} value={column} onChange={(e) => setColumn(e.target.value as ColumnId)}>
            {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </Select>
        )}
      </Field>
    </Modal>
  )
}
