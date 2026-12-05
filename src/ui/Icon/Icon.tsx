import logo20 from '../../assets/icons/logo-20.svg'
import logo24 from '../../assets/icons/logo-24.svg'
import plus16 from '../../assets/icons/plus-16.svg'
import plus18 from '../../assets/icons/plus-18.svg'
import upload24 from '../../assets/icons/upload-24.svg'
import closeA from '../../assets/icons/close-a.svg'
import closeB from '../../assets/icons/close-b.svg'
import styles from './Icon.module.css'

const ICONS = {
  'logo-20': { size: 20, urls: [logo20] },
  'logo-24': { size: 24, urls: [logo24] },
  'plus-16': { size: 16, urls: [plus16] },
  'plus-18': { size: 18, urls: [plus18] },
  'upload-24': { size: 24, urls: [upload24] },
  close: { size: 20, urls: [closeA, closeB], inner: '11.6667px' },
} as const

export type IconName = keyof typeof ICONS

interface Props {
  name: IconName
  className?: string
}

/** Renders a Figma SVG as a CSS mask so it takes `currentColor` (themeable). */
export default function Icon({ name, className }: Props) {
  const icon = ICONS[name]
  const urls = icon.urls.map((u) => `url(${u})`).join(', ')
  const inner = 'inner' in icon ? icon.inner : `${icon.size}px`
  return (
    <span
      aria-hidden="true"
      className={`${styles.icon}${className ? ` ${className}` : ''}`}
      style={{ width: icon.size, height: icon.size, maskImage: urls, WebkitMaskImage: urls, maskSize: inner, WebkitMaskSize: inner }}
    />
  )
}
