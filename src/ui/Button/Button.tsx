import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../cx'
import Icon, { type IconName } from '../Icon/Icon'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'accent' | 'ghost' | 'danger-text' | 'text'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  block?: boolean
  icon?: IconName
  children: ReactNode
}

export default function Button({ variant = 'primary', block, icon, className, children, type = 'button', ...rest }: Props) {
  return (
    <button type={type} className={cx(styles.button, styles[variant], block && styles.block, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}
