import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cx } from '../cx'
import styles from './Field.module.css'

/** ARIA attributes a Field passes to its control so hints, errors and "required" are announced. */
export interface FieldA11y {
  'aria-describedby'?: string
  'aria-invalid'?: true
  'aria-required'?: true
}

interface FieldProps {
  label: string
  /** "default" = 14px medium label (inputs); "caps" = 12px uppercase muted label */
  labelStyle?: 'default' | 'caps'
  /** Helper text shown under the control and linked to it. */
  hint?: string
  /** Validation message shown under the control, announced when it appears. */
  error?: string | null
  /** Marks the control as required for assistive tech (use when not using the native `required`). */
  required?: boolean
  className?: string
  children: (id: string, a11y: FieldA11y) => ReactNode
}

export function Field({ label, labelStyle = 'default', hint, error, required, className, children }: FieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  const a11y: FieldA11y = {
    'aria-describedby': describedBy,
    'aria-invalid': error ? true : undefined,
    'aria-required': required ? true : undefined,
  }
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={id} className={labelStyle === 'caps' ? styles.labelCaps : styles.label}>
        {label}
      </label>
      {children(id, a11y)}
      {hint && <p id={hintId} className={styles.hint}>{hint}</p>}
      {error && <p id={errorId} className={styles.error} role="alert">{error}</p>}
    </div>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(styles.control, className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(styles.control, styles.textarea, className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(styles.control, styles.select, className)} {...rest}>
      {children}
    </select>
  )
}
