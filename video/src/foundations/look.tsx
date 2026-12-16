import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion'
import { fontFamily, LEAD_IN_FRAMES } from '../theme'
import { STAGES, type Stage as JourneyStage } from './script'

// "Foundations" looks like a Zimbabwean morning: night blue for the problem, sunrise gold and brick for the story,
// clay paper for the platform, and the product's purple only where the product itself appears.
export const F = {
  night: '#0e1322',
  nightSoft: '#1a2136',
  dawn: '#f2a65a',
  gold: '#f2b544',
  brick: '#b4532a',
  brickDark: '#8a3b1c',
  mortar: '#d9c7ae',
  clay: '#f4ede3',
  paper: '#fbf8f3',
  ink: '#1d1a24',
  muted: 'rgba(29, 26, 36, 0.62)',
  green: '#1f7a4d',
  purple: '#7c3aed',
  cream: '#fff7ea',
  skin: '#5a3726',
  skinLight: '#6f4530',
  skinShade: '#47291b',
}

const OUT = Easing.bezier(0.16, 1, 0.3, 1)

/** 0 → 1 over `length` frames from `start`, eased out: for things that arrive. */
export const arrive = (frame: number, start: number, length = 18) =>
  interpolate(frame, [start, start + length], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: OUT })

/** Opacity, lift and blur for something arriving at `start`. */
export const rise = (frame: number, start: number, distance = 28): React.CSSProperties => {
  const t = arrive(frame, start)
  return { opacity: t, translate: `0px ${(1 - t) * distance}px`, filter: `blur(${(1 - t) * 8}px)` }
}

/** At a share of the narration (0–1), in frames from the scene's start. */
export const at = (speechFrames: number, share: number) => LEAD_IN_FRAMES + Math.round(speechFrames * share)

/** A line of text that arrives word by word. */
export const Words: React.FC<{ text: string; start: number; style?: React.CSSProperties; gap?: number }> = ({ text, start, style, gap = 3 }) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: '0.26em', ...style }}>
      {text.split(' ').map((word, index) => (
        <span key={index} style={{ display: 'inline-block', ...rise(frame, start + index * gap, 22) }}>
          {word}
        </span>
      ))}
    </div>
  )
}

/** A full-frame stage with a background and a soft vignette. */
export const Stage: React.FC<{ background: string; vignette?: number; children: React.ReactNode }> = ({ background, vignette = 0.35, children }) => (
  <AbsoluteFill style={{ background, fontFamily, overflow: 'hidden' }}>
    {children}
    <AbsoluteFill style={{ pointerEvents: 'none', background: `radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,${vignette}))` }} />
  </AbsoluteFill>
)

/** Film grain-free "camera": a slow push and drift so illustrated scenes never sit dead. */
export const Camera: React.FC<{ from?: number; to?: number; drift?: number; duration: number; children: React.ReactNode; origin?: string }> = ({ from = 1, to = 1.06, drift = 18, duration, children, origin = '50% 50%' }) => {
  const frame = useCurrentFrame()
  const t = interpolate(frame, [0, duration], [0, 1], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ scale: String(from + (to - from) * t), translate: `${-drift * t}px 0px`, transformOrigin: origin }}>
      {children}
    </AbsoluteFill>
  )
}

/** The journey as a course of bricks: laid stages in brick, the current one glowing gold, the rest outlined. */
export const BrickRail: React.FC<{ stage: JourneyStage; dark?: boolean; start?: number; scale?: number }> = ({ stage, dark = false, start = 4, scale = 1 }) => {
  const frame = useCurrentFrame()
  const current = STAGES.indexOf(stage)
  return (
    <div style={{ display: 'flex', gap: 6 * scale, alignItems: 'flex-end', fontFamily }}>
      {STAGES.map((name, index) => {
        const laid = index < current
        const now = index === current
        const glow = now ? 0.55 + 0.45 * Math.abs(Math.sin(frame / 18)) : 0
        return (
          <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 * scale, ...rise(frame, start + index * 2, 12) }}>
            <div
              style={{
                width: 92 * scale, height: 30 * scale, borderRadius: 5 * scale,
                background: now ? F.gold : laid ? F.brick : 'transparent',
                border: `${2 * scale}px solid ${now ? F.gold : laid ? F.brickDark : dark ? 'rgba(255,255,255,0.28)' : 'rgba(29,26,36,0.22)'}`,
                boxShadow: now ? `0 0 ${24 * glow * scale}px ${F.gold}` : laid ? `inset 0 -${4 * scale}px 0 rgba(0,0,0,0.18)` : 'none',
              }}
            />
            <span style={{ fontSize: 15 * scale, fontWeight: now ? 800 : 600, letterSpacing: 1.4 * scale, textTransform: 'uppercase', color: now ? (dark ? F.gold : F.brickDark) : dark ? 'rgba(255,255,255,0.55)' : F.muted }}>{name}</span>
          </div>
        )
      })}
    </div>
  )
}

/** A soft paper texture: faint brick courses, so the clay stage reads as a wall rather than a blank page. */
export const BrickTexture: React.FC<{ opacity?: number; color?: string }> = ({ opacity = 0.06, color = '#8a3b1c' }) => (
  <AbsoluteFill
    style={{
      opacity,
      backgroundImage: `linear-gradient(${color} 2px, transparent 2px), linear-gradient(90deg, ${color} 2px, transparent 2px)`,
      backgroundSize: '120px 48px, 120px 96px',
      backgroundPosition: '0 0, 0 0',
      maskImage: 'radial-gradient(ellipse at 50% 50%, black 20%, transparent 85%)',
    }}
  />
)
