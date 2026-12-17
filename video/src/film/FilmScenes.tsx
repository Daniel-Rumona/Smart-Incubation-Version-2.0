import { Video } from '@remotion/media'
import { AbsoluteFill, Freeze, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Phone } from '../foundations/WhatsAppScenes'
import { arrive, rise } from '../foundations/look'
import { fontFamily, FPS, LEAD_IN_FRAMES } from '../theme'
import type { Callout, Clip, Headline, Scene, Shot } from './script'

// The look of the Qx Super Agent film, in Dot Analytix colours: photoreal story scenes with a tag and a yellow
// place chip, the real product on a cream page with the one thing that matters boxed in green and labelled in
// yellow, a short headline beside it, and subtitles burned in throughout.

export const K = {
  cream: '#f5efe4',
  ink: '#16130f',
  muted: 'rgba(22, 19, 15, 0.62)',
  green: '#83b84c',
  greenDark: '#4d7f24',
  yellow: '#ffd23f',
  white: '#ffffff',
}

// ---- Subtitles --------------------------------------------------------------------------------------------------
// The narration in short lines, each shown for its share of the voice by length. Long sentences break at a comma
// or, failing that, at the space nearest the middle.

const MAX_LINE = 64

const splitLong = (text: string): string[] => {
  if (text.length <= MAX_LINE) return [text]
  const commas = [...text.matchAll(/[,;:] /g)].map((match) => match.index! + 1)
  const middle = text.length / 2
  const spaces = [...text.matchAll(/ /g)].map((match) => match.index!)
  const pick = (list: number[]) => list.reduce((best, at) => (Math.abs(at - middle) < Math.abs(best - middle) ? at : best), list[0])
  const commaCut = commas.length ? pick(commas) : -1
  const cut = commaCut > 0 && Math.abs(commaCut - middle) < text.length * 0.3 ? commaCut : pick(spaces)
  return [...splitLong(text.slice(0, cut).trim()), ...splitLong(text.slice(cut).trim())]
}

export const subtitleLines = (narration: string) => narration.split(/(?<=[.?!])\s+/).flatMap(splitLong)

export const Subtitles: React.FC<{ narration: string; speechFrames: number; onPhoto: boolean; until?: number }> = ({ narration, speechFrames, onPhoto, until }) => {
  const frame = useCurrentFrame()
  const lines = subtitleLines(narration)
  const total = lines.reduce((sum, line) => sum + line.length + 6, 0)
  let cursor = LEAD_IN_FRAMES
  const timed = lines.map((line) => {
    const start = cursor
    cursor += ((line.length + 6) / total) * speechFrames
    return { line, start, end: cursor }
  })
  const current = timed.find((entry) => frame >= entry.start && frame < entry.end + (entry === timed[timed.length - 1] ? 12 : 0))
  if (!current || (until !== undefined && frame >= until)) return null
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 54, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div
        style={{
          maxWidth: 1500, textAlign: 'center', fontFamily, fontSize: onPhoto ? 42 : 36, fontWeight: 600, lineHeight: 1.25,
          color: onPhoto ? K.white : K.ink,
          textShadow: onPhoto ? '0 2px 3px rgba(0,0,0,0.9), 0 0 18px rgba(0,0,0,0.65)' : 'none',
          padding: onPhoto ? 0 : '6px 18px', borderRadius: 10,
        }}
      >
        {current.line}
      </div>
    </div>
  )
}

// ---- Tag and chips ------------------------------------------------------------------------------------------------

export const Tag: React.FC<{ text: string; onPhoto: boolean; ai?: boolean }> = ({ text, onPhoto, ai }) => (
  <div
    style={{
      position: 'absolute', left: 60, top: 46, display: 'flex', alignItems: 'center', gap: 12, padding: '10px 18px', borderRadius: 999,
      background: onPhoto ? 'rgba(12, 10, 8, 0.45)' : K.white, boxShadow: onPhoto ? 'none' : '0 2px 10px rgba(22,19,15,0.08)',
      color: onPhoto ? K.white : K.ink, fontFamily, fontSize: 21, fontWeight: 800, letterSpacing: 3, textTransform: 'uppercase',
      backdropFilter: onPhoto ? 'blur(8px)' : undefined,
    }}
  >
    <span style={{ width: 12, height: 12, borderRadius: '50%', background: K.green }} />
    {text}
    {ai && <AiBadge />}
  </div>
)

const AiBadge: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <span style={{ background: K.yellow, color: K.ink, borderRadius: 6, padding: '2px 9px', fontSize: size, fontWeight: 800, letterSpacing: 1 }}>AI</span>
)

const Chips: React.FC<{ chip?: string; name?: string }> = ({ chip, name }) => {
  const frame = useCurrentFrame()
  if (!chip && !name) return null
  return (
    <div style={{ position: 'absolute', left: 60, top: 112, display: 'flex', gap: 12, fontFamily }}>
      {chip && <span style={{ background: K.yellow, color: K.ink, fontSize: 28, fontWeight: 800, padding: '8px 18px', borderRadius: 8, ...rise(frame, 6, 16) }}>{chip}</span>}
      {name && <span style={{ background: K.white, color: K.ink, fontSize: 28, fontWeight: 700, padding: '8px 18px', borderRadius: 8, ...rise(frame, 14, 16) }}>{name}</span>}
    </div>
  )
}

// ---- Photos -------------------------------------------------------------------------------------------------------

const Photo: React.FC<{ shot: Shot; duration: number }> = ({ shot, duration }) => {
  const frame = useCurrentFrame()
  const t = interpolate(frame, [0, duration], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const push = shot.push ?? 'in'
  const scale = push === 'in' ? 1.02 + 0.08 * t : push === 'out' ? 1.1 - 0.08 * t : 1.09
  const x = push === 'left' ? 40 - 80 * t : push === 'right' ? -40 + 80 * t : 0
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <Img src={staticFile(`photoreal/${shot.image}.png`)} style={{ width: '100%', height: '100%', objectFit: 'cover', scale: String(scale), translate: `${x}px 0px` }} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, transparent 22%, transparent 62%, rgba(0,0,0,0.55) 100%)' }} />
    </AbsoluteFill>
  )
}

/** One or more photos, crossfading in turn across the scene. */
const Photos: React.FC<{ shots: Shot[]; duration: number }> = ({ shots, duration }) => {
  const share = duration / shots.length
  return (
    <>
      {shots.map((shot, index) => {
        const from = Math.max(0, Math.round(index * share) - (index ? 12 : 0))
        const length = index === shots.length - 1 ? duration - from : Math.round((index + 1) * share) - from
        return (
          <Sequence key={shot.image} from={from} durationInFrames={length} layout="absolute-fill">
            <FadeIn on={index > 0}><Photo shot={shot} duration={length} /></FadeIn>
          </Sequence>
        )
      })}
    </>
  )
}

const FadeIn: React.FC<{ on: boolean; length?: number; children: React.ReactNode }> = ({ on, length = 12, children }) => {
  const frame = useCurrentFrame()
  return <AbsoluteFill style={{ opacity: on ? arrive(frame, 0, length) : 1 }}>{children}</AbsoluteFill>
}

type Story = Extract<Scene, { kind: 'story' }>
export const StoryScene: React.FC<{ scene: Story; speechFrames: number }> = ({ scene, speechFrames }) => {
  const { durationInFrames } = useVideoConfig()
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Photos shots={scene.shots} duration={durationInFrames} />
      <Tag text={scene.tag} onPhoto ai={scene.ai} />
      <Chips chip={scene.chip} name={scene.name} />
      <Subtitles narration={scene.narration} speechFrames={speechFrames} onPhoto />
    </AbsoluteFill>
  )
}

// ---- Headline -----------------------------------------------------------------------------------------------------

/** Text with *starred* words on a yellow marker that draws itself in. */
const Marked: React.FC<{ text: string; start: number }> = ({ text, start }) => {
  const frame = useCurrentFrame()
  const draw = arrive(frame, start, 16)
  return (
    <>
      {text.split(/(\*[^*]+\*)/).filter(Boolean).map((part, index) => part.startsWith('*') ? (
        <span key={index} style={{ backgroundImage: `linear-gradient(${K.yellow}, ${K.yellow})`, backgroundRepeat: 'no-repeat', backgroundPosition: '0 88%', backgroundSize: `${draw * 100}% 42%`, padding: '0 4px', margin: '0 -4px' }}>
          {part.slice(1, -1)}
        </span>
      ) : <span key={index}>{part}</span>)}
    </>
  )
}

const HeadlineBlock: React.FC<{ headline: Headline; left: number; width: number; start: number }> = ({ headline, left, width, start }) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ position: 'absolute', left, width, top: 0, bottom: 120, display: 'flex', flexDirection: 'column', justifyContent: 'center', fontFamily }}>
      <div style={{ width: 64, height: 8, borderRadius: 4, background: K.green, ...rise(frame, start) }} />
      <div style={{ marginTop: 26, fontSize: 68, fontWeight: 800, lineHeight: 1.06, letterSpacing: -2, color: K.ink, ...rise(frame, start + 4) }}>
        <Marked text={headline.title} start={start + 16} />
      </div>
      {headline.sub && <div style={{ marginTop: 24, fontSize: 30, fontWeight: 500, lineHeight: 1.3, color: K.muted, ...rise(frame, start + 10) }}>{headline.sub}</div>}
    </div>
  )
}

// ---- Screens ------------------------------------------------------------------------------------------------------

const PANEL = { left: 80, top: 150, width: 1180, height: 664 }
const CROSSFADE = 10
const MIN_RATE = 0.6
const MAX_RATE = 2

const zoomAt = (clip: Clip, frame: number, length: number) =>
  clip.zoom ? (clip.zoom.held ? clip.zoom.scale : 1 + (clip.zoom.scale - 1) * arrive(frame, Math.round(length * 0.15), Math.round(length * 0.3))) : 1

const Box: React.FC<{ callout: Callout; clip: Clip; length: number }> = ({ callout, clip, length }) => {
  const frame = useCurrentFrame()
  const start = Math.round(callout.from * length)
  const end = Math.round(callout.to * length)
  if (frame < start || frame > end + 8) return null
  const show = arrive(frame, start, 10) * (1 - arrive(frame, end, 8))
  const z = zoomAt(clip, frame, length)
  const ox = clip.zoom?.x ?? 0.5
  const oy = clip.zoom?.y ?? 0.5
  const x = (ox + (callout.x - ox) * z) * PANEL.width
  const y = (oy + (callout.y - oy) * z) * PANEL.height
  const w = callout.w * z * PANEL.width
  const h = callout.h * z * PANEL.height
  const above = !callout.below && y > 60
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, opacity: show, scale: String(0.94 + 0.06 * show) }}>
      <div style={{ position: 'absolute', inset: -6, border: `5px solid ${K.green}`, borderRadius: 12, boxShadow: '0 0 0 3px rgba(255,255,255,0.7)' }} />
      <div style={{ position: 'absolute', left: -6, ...(above ? { bottom: '100%', marginBottom: 12 } : { top: '100%', marginTop: 12 }), whiteSpace: 'nowrap', background: K.yellow, color: K.ink, fontFamily, fontSize: 24, fontWeight: 800, padding: '6px 14px', borderRadius: 6, boxShadow: '0 4px 14px rgba(0,0,0,0.18)' }}>
        {callout.label}
      </div>
    </div>
  )
}

const ClipPlayer: React.FC<{ clip: Clip; fadeIn: boolean }> = ({ clip, fadeIn }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const sourceFrames = Math.round((clip.to - clip.from) * FPS)
  const rate = Math.min(MAX_RATE, Math.max(MIN_RATE, sourceFrames / durationInFrames))
  const played = Math.min(durationInFrames, Math.floor(sourceFrames / rate))
  const video = <Video src={staticFile(`recordings/${clip.src}.mp4`)} muted trimBefore={Math.round(clip.from * FPS)} trimAfter={Math.round(clip.to * FPS)} playbackRate={rate} style={{ width: '100%', height: '100%' }} />
  const z = zoomAt(clip, frame, durationInFrames)
  return (
    <AbsoluteFill style={{ opacity: fadeIn ? arrive(frame, 0, CROSSFADE) : 1 }}>
      <AbsoluteFill style={{ overflow: 'hidden', borderRadius: 16, background: K.white }}>
        <AbsoluteFill style={{ scale: String(z), transformOrigin: clip.zoom ? `${clip.zoom.x * 100}% ${clip.zoom.y * 100}%` : undefined }}>
          <Sequence durationInFrames={played} layout="absolute-fill">{video}</Sequence>
          {played < durationInFrames && (
            <Sequence from={played} layout="absolute-fill">
              <Freeze frame={played - 1}>{video}</Freeze>
            </Sequence>
          )}
        </AbsoluteFill>
      </AbsoluteFill>
      {(clip.callouts ?? []).map((callout) => <Box key={callout.label} callout={callout} clip={clip} length={durationInFrames} />)}
    </AbsoluteFill>
  )
}

/** The clips one after another, each given a share of the time by its length, crossfaded. */
const Clips: React.FC<{ clips: Clip[] }> = ({ clips }) => {
  const { durationInFrames } = useVideoConfig()
  const lengths = clips.map((clip) => Math.max(0.1, clip.to - clip.from))
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const starts = lengths.map((_, index) => Math.round((durationInFrames * lengths.slice(0, index).reduce((sum, length) => sum + length, 0)) / total))
  return (
    <>
      {clips.map((clip, index) => {
        const from = Math.max(0, starts[index] - (index ? CROSSFADE : 0))
        const length = index === clips.length - 1 ? durationInFrames - from : starts[index + 1] - from
        return (
          <Sequence key={index} from={from} durationInFrames={length} layout="absolute-fill">
            <ClipPlayer clip={clip} fadeIn={index > 0} />
          </Sequence>
        )
      })}
    </>
  )
}

export const LEAD_FRAMES = 84

type ScreenS = Extract<Scene, { kind: 'screen' }>
export const ScreenScene: React.FC<{ scene: ScreenS; speechFrames: number }> = ({ scene, speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const lead = scene.lead ? LEAD_FRAMES : 0
  const page = (
    <AbsoluteFill style={{ background: K.cream, fontFamily }}>
      <Tag text={scene.tag} onPhoto={false} ai={scene.ai} />
      <div style={{ position: 'absolute', ...PANEL, borderRadius: 16, boxShadow: '0 30px 80px -30px rgba(22,19,15,0.45), 0 0 0 1px rgba(22,19,15,0.08)', ...rise(frame - lead, 0, 40) }}>
        <Clips clips={scene.clips} />
      </div>
      <HeadlineBlock headline={scene.headline} left={1330} width={520} start={6} />
    </AbsoluteFill>
  )
  return (
    <AbsoluteFill>
      {scene.lead ? (
        <>
          <Sequence durationInFrames={lead + 14} layout="absolute-fill"><Photo shot={scene.lead} duration={lead + 14} /><Tag text={scene.tag} onPhoto ai={scene.ai} /></Sequence>
          <Sequence from={lead} durationInFrames={durationInFrames - lead} layout="absolute-fill"><FadeIn on length={14}>{page}</FadeIn></Sequence>
        </>
      ) : page}
      <Subtitles narration={scene.narration} speechFrames={speechFrames} onPhoto={frame < lead} />
    </AbsoluteFill>
  )
}

// ---- Phones -------------------------------------------------------------------------------------------------------

type PhoneS = Extract<Scene, { kind: 'phone' }>
export const PhoneScene: React.FC<{ scene: PhoneS; speechFrames: number }> = ({ scene, speechFrames }) => (
  <AbsoluteFill style={{ background: K.cream, fontFamily }}>
    <Tag text={scene.tag} onPhoto={false} ai={scene.ai} />
    <div style={{ position: 'absolute', left: 430, top: 64, scale: '0.84', transformOrigin: 'top left' }}>
      <Phone chat={scene.chat} speechFrames={speechFrames} />
    </div>
    <HeadlineBlock headline={scene.headline} left={960} width={760} start={6} />
    <Subtitles narration={scene.narration} speechFrames={speechFrames} onPhoto={false} />
  </AbsoluteFill>
)

// ---- Stat and title ---------------------------------------------------------------------------------------------

type StatS = Extract<Scene, { kind: 'stat' }>
export const StatScene: React.FC<{ scene: StatS; speechFrames: number }> = ({ scene, speechFrames }) => {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={{ background: K.cream, fontFamily }}>
      <Tag text={scene.tag} onPhoto={false} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', justifyContent: 'center', gap: 180 }}>
        {scene.figures.map((figure, index) => {
          const start = LEAD_IN_FRAMES + Math.round(speechFrames * (index ? 0.55 : 0.18))
          return (
            <div key={figure.label} style={{ width: 560, textAlign: 'center', ...rise(frame, start, 40) }}>
              <div style={{ fontSize: 230, fontWeight: 800, letterSpacing: -8, lineHeight: 1, color: K.greenDark }}>{figure.value}</div>
              <div style={{ marginTop: 18, fontSize: 38, fontWeight: 600, color: K.ink }}>{figure.label}</div>
            </div>
          )
        })}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 720, textAlign: 'center', fontSize: 22, color: K.muted, ...rise(frame, 20) }}>Source: {scene.source}</div>
      <Subtitles narration={scene.narration} speechFrames={speechFrames} onPhoto={false} />
    </AbsoluteFill>
  )
}

type TitleS = Extract<Scene, { kind: 'title' }>
export const TitleScene: React.FC<{ scene: TitleS; speechFrames: number }> = ({ scene, speechFrames }) => {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={{ background: K.ink, fontFamily }}>
      <Tag text="Dot Analytix" onPhoto />
      <div style={{ position: 'absolute', inset: 0, bottom: 120, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: K.cream }}>
        <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 8, textTransform: 'uppercase', color: K.green, ...rise(frame, 4) }}>Introducing</div>
        <div style={{ marginTop: 20, fontSize: 160, fontWeight: 800, letterSpacing: -6, lineHeight: 1, ...rise(frame, 10, 40) }}>
          <span style={{ color: K.cream }}>{scene.title.replace(/\*([^*]+)\*/, '').trim()} </span>
          <span style={{ color: K.yellow }}>{scene.title.match(/\*([^*]+)\*/)?.[1]}</span>
        </div>
        <div style={{ marginTop: 34, fontSize: 40, fontWeight: 500, color: 'rgba(245,239,228,0.78)', ...rise(frame, 26) }}>{scene.line}</div>
      </div>
      <Subtitles narration={scene.narration} speechFrames={speechFrames} onPhoto />
    </AbsoluteFill>
  )
}

// ---- Three ways in -----------------------------------------------------------------------------------------------

const DoorIcon: React.FC<{ index: number }> = ({ index }) => (
  <svg width={64} height={64} viewBox="0 0 64 64" fill="none">
    {index === 0 && (
      // Bricks: a programme builds the business course by course.
      <g fill={K.green}>
        <rect x="6" y="40" width="24" height="14" rx="2" /><rect x="34" y="40" width="24" height="14" rx="2" />
        <rect x="18" y="24" width="24" height="14" rx="2" opacity="0.8" /><rect x="26" y="8" width="12" height="14" rx="2" opacity="0.6" />
      </g>
    )}
    {index === 1 && (
      // A person: an expert of your choosing.
      <g fill={K.green}><circle cx="32" cy="20" r="11" /><path d="M10 56c0-12.2 9.8-20 22-20s22 7.8 22 20z" /></g>
    )}
    {index === 2 && (
      // A spark: an AI agent.
      <g fill={K.green}><path d="M30 6c2 12 6 18 22 22-16 4-20 10-22 22-2-12-6-18-22-22 16-4 20-10 22-22z" /><circle cx="52" cy="50" r="5" opacity="0.7" /></g>
    )}
  </svg>
)

type DoorsS = Extract<Scene, { kind: 'doors' }>
export const DoorsScene: React.FC<{ scene: DoorsS; speechFrames: number }> = ({ scene, speechFrames }) => {
  const frame = useCurrentFrame()
  const shares = [0.34, 0.52, 0.7]
  return (
    <AbsoluteFill style={{ background: K.cream, fontFamily }}>
      <Tag text={scene.tag} onPhoto={false} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontSize: 76, fontWeight: 800, letterSpacing: -2, color: K.ink, ...rise(frame, 4, 30) }}>
        <Marked text={scene.title} start={18} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center', gap: 48 }}>
        {scene.doors.map((door, index) => {
          const start = LEAD_IN_FRAMES + Math.round(speechFrames * shares[index])
          return (
            <div key={door.title} style={{ width: 500, height: 420, borderRadius: 24, background: K.white, boxShadow: '0 30px 70px -34px rgba(22,19,15,0.45)', padding: '40px 40px', display: 'flex', flexDirection: 'column', gap: 18, position: 'relative', ...rise(frame, start, 50) }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <DoorIcon index={index} />
                <span style={{ width: 52, height: 52, borderRadius: '50%', border: `3px solid ${K.green}`, color: K.greenDark, fontSize: 26, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{index + 1}</span>
              </div>
              <div style={{ marginTop: 10, fontSize: 46, fontWeight: 800, lineHeight: 1.05, letterSpacing: -1, color: K.ink, display: 'flex', alignItems: 'center', gap: 14 }}>
                {door.title}{door.ai && <AiBadge size={24} />}
              </div>
              <div style={{ fontSize: 28, lineHeight: 1.35, color: K.muted }}>{door.line}</div>
              {door.who && <div style={{ position: 'absolute', left: 40, bottom: 36, background: K.yellow, color: K.ink, fontSize: 24, fontWeight: 800, padding: '6px 14px', borderRadius: 6 }}>{door.who}</div>}
            </div>
          )
        })}
      </div>
      <Subtitles narration={scene.narration} speechFrames={speechFrames} onPhoto={false} />
    </AbsoluteFill>
  )
}

// ---- Close and end card -------------------------------------------------------------------------------------------

type CloseS = Extract<Scene, { kind: 'close' }>
export const CloseScene: React.FC<{ scene: CloseS; speechFrames: number }> = ({ scene, speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const card = LEAD_IN_FRAMES + speechFrames + 16
  const show = arrive(frame, card, 22)
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <Photos shots={scene.shots} duration={card + 22} />
      <Tag text={scene.tag} onPhoto />
      <Subtitles narration={scene.narration} speechFrames={speechFrames} onPhoto until={card} />
      {frame >= card && (
        <AbsoluteFill style={{ background: K.white, opacity: show, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Img src={staticFile('photoreal/dot-analytix-logo.png')} style={{ width: 560, ...rise(frame, card + 6, 24) }} />
          <div style={{ marginTop: 34, fontSize: 30, fontWeight: 800, letterSpacing: 9, color: K.ink, ...rise(frame, card + 14) }}>SMART INCUBATION PLATFORM</div>
          <div style={{ marginTop: 22, fontSize: 30, fontWeight: 600, color: K.greenDark, ...rise(frame, card + 20) }}>Qx-Core · Smart Qx · Smart Incubation</div>
          <div style={{ marginTop: 18, fontSize: 28, fontWeight: 500, color: K.muted, ...rise(frame, card + 26) }}>dotanalytix.co.zw</div>
          <div style={{ position: 'absolute', bottom: 56, width: 1300, textAlign: 'center', fontSize: 21, lineHeight: 1.45, color: K.muted, opacity: arrive(frame, card + 34, 20) }}>
            Rutendo, Ronald and their businesses are fictional. Story scenes are a dramatisation made with Gemini;
            every screen is the real product, with demo data.
          </div>
        </AbsoluteFill>
      )}
      {frame >= durationInFrames - 1 && null}
    </AbsoluteFill>
  )
}
