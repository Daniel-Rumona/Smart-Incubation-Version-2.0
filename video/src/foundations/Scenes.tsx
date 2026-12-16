import { AbsoluteFill, getStaticFiles, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import { BrandMark } from '../components/BrandMark'
import { AppWindow, Clips } from '../pitch/FeatureScene'
import { fontFamily } from '../theme'
import { arrive, at, BrickRail, BrickTexture, Camera, F, rise, Stage, Words } from './look'
import { Rutendo } from './People'
import { STAGES, type Clip, type Stage as JourneyStage } from './script'

// The film's own scenes between the story and the phone: the numbers, the reveal, the journey, the app, and the close.

// ---- The numbers ----------------------------------------------------------------------------------------------------

/** "1.6 million" counts up from 0.0; "8%" from 0; anything else ("6 in 10") just arrives. */
const CountUp: React.FC<{ value: string; start: number; length: number }> = ({ value, start, length }) => {
  const frame = useCurrentFrame()
  const match = /^([\d.]+)(.*)$/.exec(value)
  if (!match || value.includes(' in ')) return <>{value}</>
  const target = Number(match[1])
  const decimals = match[1].includes('.') ? match[1].split('.')[1].length : 0
  const shown = target * arrive(frame, start, length)
  return <>{shown.toFixed(decimals)}{match[2]}</>
}

/** Ten figures, `lit` of them gold: for "6 in 10". */
const TenPeople: React.FC<{ lit: number; start: number }> = ({ lit, start }) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ display: 'flex', gap: 14, marginTop: 26 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <svg key={i} width={46} height={80} viewBox="0 0 46 80" style={{ ...rise(frame, start + i * 3, 14) }}>
          <circle cx={23} cy={14} r={12} fill={i < lit ? F.gold : 'rgba(255,255,255,0.22)'} />
          <path d="M4 80 C4 44 10 32 23 32 C36 32 42 44 42 80 Z" fill={i < lit ? F.gold : 'rgba(255,255,255,0.22)'} />
        </svg>
      ))}
    </div>
  )
}

/** A share of a whole, as a ring that fills. */
const Ring: React.FC<{ share: number; start: number; size?: number }> = ({ share, start, size = 230 }) => {
  const frame = useCurrentFrame()
  const r = size / 2 - 14
  const c = 2 * Math.PI * r
  const t = arrive(frame, start, 40)
  return (
    <svg width={size} height={size} style={{ rotate: '-90deg', flex: 'none' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={20} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={F.gold} strokeWidth={20} strokeLinecap="round" strokeDasharray={`${c * share * t} ${c}`} />
    </svg>
  )
}

export const StatScene: React.FC<{ figures: { value: string; label: string }[]; source: string; speechFrames: number }> = ({ figures, source, speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  return (
    <Stage background={`radial-gradient(ellipse at 30% 30%, ${F.nightSoft} 0%, ${F.night} 70%)`} vignette={0.5}>
      <BrickTexture opacity={0.05} color="#f2b544" />
      <Camera duration={durationInFrames} from={1.0} to={1.03} drift={0}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '0 140px 60px' }}>
         <div style={{ display: 'flex', justifyContent: 'center', alignItems: figures.length > 1 ? 'flex-start' : 'center', gap: 160 }}>
          {figures.map((figure, index) => {
            const start = at(speechFrames, figures.length > 1 ? 0.02 + index * 0.45 : 0.05)
            const percent = /^(\d+)%$/.exec(figure.value)
            const tenths = /^(\d+) in 10$/.exec(figure.value)
            const pair = figures.length > 1
            return (
              <div key={figure.label} style={{ display: 'flex', flexDirection: pair ? 'column' : 'row', alignItems: 'center', gap: pair ? 30 : 70, textAlign: pair ? 'center' : 'left', maxWidth: pair ? 760 : 1500, ...rise(frame, start, 30) }}>
                {percent && <Ring share={Number(percent[1]) / 100} start={start} size={pair ? 220 : 320} />}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: pair ? 'center' : 'flex-start' }}>
                  <div style={{ fontSize: pair ? 140 : 210, fontWeight: 800, letterSpacing: -5, lineHeight: 1, color: F.gold, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    <CountUp value={figure.value} start={start} length={36} />
                  </div>
                  <div style={{ fontSize: pair ? 42 : 52, fontWeight: 600, color: '#fff', marginTop: 14, maxWidth: pair ? 640 : 1000, lineHeight: 1.2 }}>{figure.label}</div>
                  {tenths && <TenPeople lit={Number(tenths[1])} start={start + 10} />}
                </div>
              </div>
            )
          })}
         </div>
        </div>
      </Camera>
      <div style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', bottom: 64, fontSize: 22, color: 'rgba(255,255,255,0.55)', ...rise(frame, 20, 10) }}>Source: {source}</div>
    </Stage>
  )
}

// ---- The reveal -----------------------------------------------------------------------------------------------------

const Wordmark: React.FC<{ size: number; dark?: boolean }> = ({ size, dark }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.35 }}>
    <BrandMark size={size} />
    <div style={{ fontSize: size * 0.62, fontWeight: 800, letterSpacing: -size * 0.02, color: dark ? '#fff' : F.ink }}>Smart Incubation</div>
  </div>
)

export const RevealScene: React.FC<{ speechFrames: number }> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const reveal = at(speechFrames, 0.8)
  const dawn = arrive(frame, at(speechFrames, 0.1), Math.round(speechFrames * 0.7))
  const layers = ['Assessment', 'Support', 'Results']
  return (
    <Stage background={F.night} vignette={0.4}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${F.night} 0%, #3b2d4f ${70 - dawn * 30}%, ${F.dawn} 140%)`, opacity: dawn }} />
      <Camera duration={durationInFrames} from={1.0} to={1.04} drift={0}>
        {/* Connected, structured, measurable: three words, then three bricks laid one on another. */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 170, display: 'flex', justifyContent: 'center', gap: 50, opacity: 1 - arrive(frame, reveal - 6, 14) }}>
          {['Connected.', 'Structured.', 'Measurable.'].map((word, index) => (
            <div key={word} style={{ fontSize: 76, fontWeight: 800, letterSpacing: -2, color: '#fff', ...rise(frame, at(speechFrames, 0.06 + index * 0.08), 24) }}>{word}</div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 420, display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', gap: 12, opacity: 1 - arrive(frame, reveal - 6, 14) }}>
          {layers.map((layer, index) => {
            const t = arrive(frame, at(speechFrames, 0.38 + index * 0.13), 16)
            return (
              <div key={layer} style={{ width: 520 - index * 40, height: 96, borderRadius: 10, background: index === 2 ? F.gold : F.brick, boxShadow: 'inset 0 -10px 0 rgba(0,0,0,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800, color: index === 2 ? F.ink : '#fff', opacity: t, translate: `0 ${(1 - t) * -160}px` }}>
                {layer}
              </div>
            )
          })}
        </div>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', ...rise(frame, reveal, 30) }}>
          <div style={{ scale: String(interpolate(arrive(frame, reveal, 30), [0, 1], [0.9, 1])) }}><Wordmark size={140} dark /></div>
          <div style={{ marginTop: 34, fontSize: 34, fontWeight: 600, letterSpacing: 6, color: 'rgba(255,255,255,0.8)', ...rise(frame, reveal + 14, 16) }}>CONNECTED · STRUCTURED · MEASURABLE</div>
        </div>
      </Camera>
    </Stage>
  )
}

// ---- The journey ----------------------------------------------------------------------------------------------------

export const JourneyScene: React.FC<{ speechFrames: number; short: boolean }> = ({ speechFrames, short }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  // The full narration names each stage between about 30% and 72% of the way through; the short one lays them quickly.
  const [from, to] = short ? [0.12, 0.55] : [0.32, 0.72]
  const brickAt = (index: number) => at(speechFrames, from + ((to - from) * index) / (STAGES.length - 1))
  const rutendoAt = at(speechFrames, short ? 0.72 : 0.84)
  return (
    <Stage background={F.clay} vignette={0.15}>
      <BrickTexture opacity={0.07} />
      <Camera duration={durationInFrames} from={1.0} to={1.04} drift={0}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center' }}>
          <Words text="One platform. One journey for every business." start={6} style={{ justifyContent: 'center', fontSize: 66, fontWeight: 800, letterSpacing: -2, color: F.ink }} />
        </div>
        {/* Seven bricks, laid as each stage is named, rising like a wall's first course. */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 14 }}>
          {STAGES.map((name, index) => {
            const t = arrive(frame, brickAt(index), 16)
            return (
              <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, translate: `0 ${-index * 26}px` }}>
                <div style={{ width: 210, height: 84, borderRadius: 10, background: index === STAGES.length - 1 ? F.gold : F.brick, boxShadow: 'inset 0 -10px 0 rgba(0,0,0,0.18), 0 20px 30px -20px rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 800, color: index === STAGES.length - 1 ? F.ink : '#fff', opacity: t, translate: `0 ${(1 - t) * -200}px` }}>
                  {name}
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, color: F.muted, opacity: t }}>{index + 1}</div>
              </div>
            )
          })}
        </div>
        {/* "Here is how it worked for Rutendo." */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22, ...rise(frame, rutendoAt, 24) }}>
          <div style={{ width: 110, height: 110, borderRadius: '50%', overflow: 'hidden', background: F.cream, position: 'relative', boxShadow: '0 0 0 5px #fff' }}>
            <div style={{ position: 'absolute', left: -30, top: -20, width: 170, height: 221 }}><Rutendo prop="none" /></div>
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, color: F.ink }}>Rutendo’s journey</div>
        </div>
      </Camera>
    </Stage>
  )
}

// ---- The app ----------------------------------------------------------------------------------------------------------

const WINDOW_W = 1440

const recordingExists = (src: string) => getStaticFiles().some((file) => file.name === `recordings/${src}.mp4`)

/** Until a recording is made, a plain card says which one goes here, so a draft render still runs end to end. */
const Pending: React.FC<{ clips: Clip[] }> = ({ clips }) => (
  <AbsoluteFill style={{ background: '#f6f5fb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily, color: F.muted, fontSize: 30 }}>
    Screen recording: {clips.map((clip) => clip.src).join(', ')}
  </AbsoluteFill>
)

export const ScreenScene: React.FC<{ stage: JourneyStage; label: string; clips: Clip[] }> = ({ stage, label, clips }) => {
  const frame = useCurrentFrame()
  const ready = clips.every((clip) => recordingExists(clip.src))
  return (
    <Stage background={F.clay} vignette={0.1}>
      <BrickTexture opacity={0.06} />
      <div style={{ position: 'absolute', left: 240, top: 36, display: 'flex', alignItems: 'center', gap: 16, ...rise(frame, 2, 20) }}>
        <span style={{ padding: '7px 16px', borderRadius: 999, background: F.gold, color: F.ink, fontSize: 20, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase' }}>{stage}</span>
        <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.8, color: F.ink }}>{label}</span>
      </div>
      <AppWindow color={F.purple} width={WINDOW_W} style={{ position: 'absolute', left: (1920 - WINDOW_W) / 2, top: 100 }}>
        {ready ? <Clips clips={clips} /> : <Pending clips={clips} />}
      </AppWindow>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 22, display: 'flex', justifyContent: 'center' }}><BrickRail stage={stage} scale={0.8} /></div>
    </Stage>
  )
}

// ---- Who it is for ----------------------------------------------------------------------------------------------------

const AUDIENCES: { name: string; icon: string }[] = [
  { name: 'Incubators', icon: 'M12 3l9 5-9 5-9-5 9-5zm-6 8v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5' },
  { name: 'Enterprise development agencies', icon: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6' },
  { name: 'Government programmes', icon: 'M3 10h18L12 4 3 10zm2 0v8m4-8v8m6-8v8m4-8v8M3 20h18' },
  { name: 'Development partners', icon: 'M7 11l5-5 5 5M12 6v13M5 21h14' },
]

export const WhoScene: React.FC<{ speechFrames: number }> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const verbs = ['Onboard', 'Assess', 'Support', 'Measure', 'Report']
  return (
    <Stage background={F.clay} vignette={0.12}>
      <BrickTexture opacity={0.07} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 150, display: 'flex', justifyContent: 'center', gap: 30 }}>
        {AUDIENCES.map((audience, index) => (
          <div key={audience.name} style={{ width: 360, height: 300, padding: 34, borderRadius: 26, background: '#fff', boxShadow: '0 40px 80px -45px rgba(21,18,31,0.45)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', ...rise(frame, at(speechFrames, 0.02 + index * 0.1), 30) }}>
            <div style={{ width: 76, height: 76, borderRadius: 20, background: 'rgba(124,58,237,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={42} height={42} viewBox="0 0 24 24" fill="none" stroke={F.purple} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round"><path d={audience.icon} /></svg>
            </div>
            <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.12, letterSpacing: -0.8, color: F.ink }}>{audience.name}</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', fontSize: 46, fontWeight: 800, color: F.ink, letterSpacing: -1, ...rise(frame, at(speechFrames, 0.45), 20) }}>One platform, for every business you serve</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 680, display: 'flex', justifyContent: 'center', gap: 14 }}>
        {verbs.map((verb, index) => {
          const t = arrive(frame, at(speechFrames, 0.55 + index * 0.07), 14)
          return (
            <div key={verb} style={{ width: 250, height: 90, borderRadius: 10, background: index === verbs.length - 1 ? F.gold : F.brick, boxShadow: 'inset 0 -10px 0 rgba(0,0,0,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 800, color: index === verbs.length - 1 ? F.ink : '#fff', opacity: t, translate: `0 ${(1 - t) * -160}px` }}>
              {verb}
            </div>
          )
        })}
      </div>
    </Stage>
  )
}

// ---- The close ---------------------------------------------------------------------------------------------------------

export const CloseScene: React.FC<{ speechFrames: number }> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const card = at(speechFrames, 0.84)
  const lines = arrive(frame, card - 8, 14)
  return (
    <Stage background={`linear-gradient(180deg, ${F.night} 0%, #2b2442 60%, #4a2f3a 100%)`} vignette={0.45}>
      <BrickTexture opacity={0.05} color="#f2b544" />
      <Camera duration={durationInFrames} from={1.0} to={1.03} drift={0}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '0 220px', textAlign: 'center', opacity: 1 - lines }}>
          <Words text="We don’t just support businesses." start={at(speechFrames, 0)} style={{ justifyContent: 'center', fontSize: 70, fontWeight: 800, letterSpacing: -2, color: '#fff' }} />
          <Words text="We help build the systems, capabilities and foundations that enable them to grow." start={at(speechFrames, 0.24)} gap={3} style={{ justifyContent: 'center', marginTop: 34, fontSize: 52, fontWeight: 600, lineHeight: 1.25, color: F.gold }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', ...rise(frame, card, 30) }}>
          <BrandMark size={150} />
          <div style={{ marginTop: 44, fontSize: 76, fontWeight: 800, letterSpacing: 10, color: '#fff' }}>SMART INCUBATION PLATFORM</div>
          <div style={{ marginTop: 18, fontSize: 36, fontWeight: 600, color: 'rgba(255,255,255,0.8)', ...rise(frame, card + 10, 16) }}>Powered by Quantilytix</div>
          <div style={{ marginTop: 60, padding: '14px 34px', borderRadius: 999, border: `2px solid ${F.gold}`, fontSize: 32, fontWeight: 700, letterSpacing: 2, color: F.gold, ...rise(frame, card + 22, 16) }}>quantilytix.co.za</div>
        </div>
      </Camera>
      {/* Fade to black over the last second. */}
      <AbsoluteFill style={{ background: '#000', opacity: interpolate(frame, [durationInFrames - 30, durationInFrames], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }} />
    </Stage>
  )
}
