import type { ReactNode } from 'react'
import { cx } from '../cx'
import styles from './Pill.module.css'

type Tone = 'count' | 'high' | 'medium' | 'low'

export default function Pill({ tone = 'count', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx(styles.pill, styles[tone])}>{children}</span>
}
