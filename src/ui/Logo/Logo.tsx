import { cx } from '../cx'
import Icon from '../Icon/Icon'
import styles from './Logo.module.css'

export default function Logo({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  return (
    <span className={cx(styles.logo, styles[size])}>
      <Icon name={size === 'lg' ? 'logo-24' : 'logo-20'} />
    </span>
  )
}
