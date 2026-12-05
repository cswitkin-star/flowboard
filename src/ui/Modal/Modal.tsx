import { useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import IconButton from '../Button/IconButton'
import styles from './Modal.module.css'

interface Props {
  title: string
  onClose: () => void
  /** Render as a <form> and call onSubmit; otherwise a plain dialog. */
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void
  children: ReactNode
  footer?: ReactNode
}

export default function Modal({ title, onClose, onSubmit, children, footer }: Props) {
  const panelRef = useRef<HTMLElement | null>(null)
  // Keep the latest onClose in a ref so callers can pass inline closures without
  // re-running the focus effect (which would steal focus while the user types).
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    const focusables = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>('input,select,textarea,button,[href]') ?? []).filter((el) => !el.hasAttribute('disabled'))
    const first = panel?.querySelector<HTMLElement>('input,textarea,select')
    ;(first ?? focusables()[0])?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
      if (e.key === 'Tab') {
        const f = focusables()
        if (!f.length) return
        const a = f[0]
        const z = f[f.length - 1]
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus()
    }
  }, [])

  const body = (
    <>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </>
  )

  return (
    <div className={styles.overlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {onSubmit ? (
        <form ref={panelRef as React.RefObject<HTMLFormElement>} className={styles.panel} role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit}>
          {body}
        </form>
      ) : (
        <div ref={panelRef as React.RefObject<HTMLDivElement>} className={styles.panel} role="dialog" aria-modal="true" aria-label={title}>
          {body}
        </div>
      )}
    </div>
  )
}
