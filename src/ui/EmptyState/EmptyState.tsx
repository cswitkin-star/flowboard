import Icon from '../Icon/Icon'
import styles from './EmptyState.module.css'

export default function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.empty}>
      <Icon name="upload-24" />
      <p>{children}</p>
    </div>
  )
}
