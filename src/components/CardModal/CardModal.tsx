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
  /** Resolves when the card is saved (modal then closes); rejects to keep the modal open. */
  onSave: (draft: CardDraft) => Promise<void>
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
  const [discarding, setDiscarding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)

  const initial = {
    title: card?.title ?? '',
    description: card?.description ?? '',
    priority: card?.priority ?? 'Medium',
    dueDate: card?.dueDate ?? '',
    column: card?.column ?? defaultColumn,
  }
  const dirty =
    title !== initial.title ||
    description !== initial.description ||
    priority !== initial.priority ||
    dueDate !== initial.dueDate ||
    column !== initial.column

  // Closing with unsaved edits asks first instead of silently discarding them.
  const requestClose = () => {
    if (busy) return
    if (dirty) {
      setConfirming(false)
      setDiscarding(true)
    } else {
      onClose()
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!title.trim()) {
      setNameError('Give the card a name.')
      e.currentTarget.querySelector('input')?.focus()
      return
    }
    setBusy(true)
    setError(null)
    setDiscarding(false)
    try {
      await onSave({ title: title.trim(), description: description.trim(), priority, dueDate, column })
    } catch (err) {
      console.error('save card failed', err)
      setError("Couldn't save your changes. Your edits are still here, so try again.")
      setBusy(false)
    }
  }

  const footer = (
    <>
      {discarding ? (
        <span className={styles.confirm}>
          <span role="alert">Discard your changes?</span>
          <Button variant="danger-text" onClick={onClose}>Discard</Button>
          <Button variant="text" autoFocus onClick={() => setDiscarding(false)}>Keep editing</Button>
        </span>
      ) : card && onDelete ? (
        confirming ? (
          <span className={styles.confirm}>
            <span role="alert">Delete this card?</span>
            <Button variant="danger-text" onClick={onDelete}>Yes, delete</Button>
            <Button variant="text" autoFocus onClick={() => setConfirming(false)}>Keep</Button>
          </span>
        ) : (
          <Button variant="danger-text" className={styles.deleteBtn} onClick={() => setConfirming(true)}>Delete card</Button>
        )
      ) : (
        <span />
      )}
      <div className={styles.actions}>
        <Button variant="ghost" onClick={requestClose}>Cancel</Button>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
      </div>
    </>
  )

  return (
    <Modal title="Card" onClose={requestClose} onSubmit={submit} footer={footer}>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Field label="Name" required error={nameError}>
        {(id, a11y) => <Input id={id} {...a11y} maxLength={200} placeholder="Enter card name..." value={title} onChange={(e) => { setTitle(e.target.value); setNameError(null); setError(null) }} />}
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
