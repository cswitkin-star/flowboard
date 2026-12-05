import type { HTMLAttributes } from 'react'
import { cx } from '../cx'
import styles from './Surface.module.css'

interface Props extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean
}

/** White bordered container used by task cards, board tiles and the login card. */
export default function Surface({ elevated, className, ...rest }: Props) {
  return <div className={cx(styles.surface, elevated && styles.elevated, className)} {...rest} />
}
