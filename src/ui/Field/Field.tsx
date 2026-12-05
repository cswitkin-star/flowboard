import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cx } from '../cx'
import styles from './Field.module.css'

interface FieldProps {
  label: string
  /** "default" = 14px medium label (inputs); "caps" = 12px uppercase muted label */
  labelStyle?: 'default' | 'caps'
  className?: string
  children: (id: string) => ReactNode
}

export function Field({ label, labelStyle = 'default', className, children }: FieldProps) {
  const id = useId()
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={id} className={labelStyle === 'caps' ? styles.labelCaps : styles.label}>
        {label}
      </label>
      {children(id)}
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
