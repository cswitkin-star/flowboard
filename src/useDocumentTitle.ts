import { useEffect } from 'react'

/** Sets a distinct page title per screen (WCAG 2.4.2). */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} – Flowboard` : 'Flowboard'
  }, [title])
}
