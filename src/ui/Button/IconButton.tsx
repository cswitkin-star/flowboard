import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../cx'
import Icon, { type IconName } from '../Icon/Icon'
import styles from './IconButton.module.css'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
}

export default function IconButton({ icon, label, className, type = 'button', ...rest }: Props) {
  return (
    <button type={type} aria-label={label} title={label} className={cx(styles.iconButton, className)} {...rest}>
      <Icon name={icon} />
    </button>
  )
}
