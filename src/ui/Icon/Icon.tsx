import type { ReactNode } from 'react'

/**
 * Icons from the FlowBoard Figma "Icons" page (Icon/Plus, Icon/Upload, Icon/Close, Icon/Logo).
 * Rendered as inline SVG that strokes with `currentColor`, so they follow the theme and never depend on
 * a separate image/mask request (the previous CSS-mask approach failed to render in some browsers).
 */
const LOGO = 'M9 17V7M9 17C9 17.5304 8.78929 18.0391 8.41421 18.4142C8.03914 18.7893 7.53043 19 7 19H5C4.46957 19 3.96086 18.7893 3.58579 18.4142C3.21071 18.0391 3 17.5304 3 17V7C3 6.46957 3.21071 5.96086 3.58579 5.58579C3.96086 5.21071 4.46957 5 5 5H7C7.53043 5 8.03914 5.21071 8.41421 5.58579C8.78929 5.96086 9 6.46957 9 7M9 17C9 17.5304 9.21071 18.0391 9.58579 18.4142C9.96086 18.7893 10.4696 19 11 19H13C13.5304 19 14.0391 18.7893 14.4142 18.4142C14.7893 18.0391 15 17.5304 15 17M9 7C9 6.46957 9.21071 5.96086 9.58579 5.58579C9.96086 5.21071 10.4696 5 11 5H13C13.5304 5 14.0391 5.21071 14.4142 5.58579C14.7893 5.96086 15 6.46957 15 7M15 17V7M15 17C15 17.5304 15.2107 18.0391 15.5858 18.4142C15.9609 18.7893 16.4696 19 17 19H19C19.5304 19 20.0391 18.7893 20.4142 18.4142C20.7893 18.0391 21 17.5304 21 17V7C21 6.46957 20.7893 5.96086 20.4142 5.58579C20.0391 5.21071 19.5304 5 19 5H17C16.4696 5 15.9609 5.21071 15.5858 5.58579C15.2107 5.96086 15 6.46957 15 7'

interface Def {
  /** Rendered size in px. */
  size: number
  /** Coordinate system of the paths below. */
  box: number
  /** Stroke width in the path coordinate system. */
  stroke: number
  paths: ReactNode
}

const plus = (
  <>
    <path d="M3.33333 8H12.6667" />
    <path d="M8 3.33333V12.6667" />
  </>
)

const ICONS = {
  // Icon/Logo (Figma 2177:254): 20px brand mark, always on the primary badge.
  'logo-20': { size: 20, box: 24, stroke: 2, paths: <path d={LOGO} /> },
  // Same mark at 24px for the large login badge.
  'logo-24': { size: 24, box: 24, stroke: 2, paths: <path d={LOGO} /> },
  // Icon/Plus (Figma 2177:242): 16px, also used at 18px on "New Board".
  'plus-16': { size: 16, box: 16, stroke: 1.33333, paths: plus },
  'plus-18': { size: 18, box: 16, stroke: 1.33333, paths: plus },
  // Icon/Upload (Figma 2177:247): 24px empty-state drop zone.
  'upload-24': {
    size: 24,
    box: 24,
    stroke: 2,
    paths: (
      <>
        <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" />
        <path d="M17 8L12 3L7 8" />
        <path d="M12 3V15" />
      </>
    ),
  },
  // Icon/Close (Figma 2177:251): 12px modal close.
  close: {
    size: 12,
    box: 12,
    stroke: 1.71428,
    paths: (
      <>
        <path d="M0.857142 0.857142L11.1428 11.1428" />
        <path d="M11.1428 0.857142L0.857142 11.1428" />
      </>
    ),
  },
} satisfies Record<string, Def>

export type IconName = keyof typeof ICONS

interface Props {
  name: IconName
  className?: string
}

export default function Icon({ name, className }: Props) {
  const { size, box, stroke, paths } = ICONS[name] as Def
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${box} ${box}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: 'none', display: 'block' }}
    >
      {paths}
    </svg>
  )
}
