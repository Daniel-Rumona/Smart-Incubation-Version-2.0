import { loadFont as loadHand } from '@remotion/google-fonts/Caveat'
import { Video } from '@remotion/media'
import { AbsoluteFill, getStaticFiles, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { fontFamily } from '../theme'
import { arrive, at, Camera, F, rise, Stage } from './look'
import { Person, Rutendo, Tatenda } from './People'
import type { Motif } from './script'

// The live-action scenes, drawn: stand-ins until the shoot, each matching the shot described in script.ts.

const { fontFamily: hand } = loadHand('normal', { weights: ['600', '700'], subsets: ['latin'] })

type Props = { speechFrames: number; caption?: string }

// ---- Shared pieces -------------------------------------------------------------------------------------------------

/** A msasa tree: Zimbabwe's flat-topped woodland tree, its new leaves red in spring. */
const Msasa: React.FC<{ x: number; y: number; s?: number; color?: string; leaf?: string }> = ({ x, y, s = 1, color = '#2a1f1a', leaf }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-6 0 L-4 -150 C-30 -190 -70 -200 -90 -210 M-4 -150 L4 -150 C20 -200 70 -205 90 -214 M2 -150 L6 0 Z" stroke={color} strokeWidth={10} fill={color} strokeLinecap="round" />
    {[[-110, -232, 80], [-40, -250, 90], [40, -246, 86], [112, -230, 76], [0, -268, 70]].map(([cx, cy, r], i) => (
      <ellipse key={i} cx={cx} cy={cy} rx={r} ry={r * 0.36} fill={leaf ?? color} />
    ))}
  </g>
)

const SmallJar: React.FC<{ x: number; y: number; s?: number; lid?: string }> = ({ x, y, s = 1, lid = '#c0392b' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-20} y={-6} width={40} height={52} rx={7} fill="#f6efe6" />
    <rect x={-16} y={4} width={32} height={38} rx={5} fill="#a0632e" />
    <rect x={-22} y={-14} width={44} height={11} rx={3} fill={lid} />
    <rect x={-16} y={14} width={32} height={15} rx={2} fill={F.cream} />
    <rect x={-10} y={19} width={20} height={4} rx={2} fill={F.green} />
  </g>
)

const Shelf: React.FC<{ x: number; y: number; w: number; jars: number; neat?: boolean; frame: number; start?: number }> = ({ x, y, w, jars, neat = true, frame, start = 0 }) => (
  <g>
    <rect x={x} y={y + 46} width={w} height={12} rx={3} fill="#8a5a33" />
    {Array.from({ length: jars }, (_, i) => {
      const jx = x + 30 + (i * (w - 60)) / Math.max(1, jars - 1)
      const tilt = neat ? 0 : ((i * 37) % 11) - 5
      return <g key={i} opacity={arrive(frame, start + i * 2, 10)} transform={`rotate(${tilt} ${jx} ${y + 40})`}><SmallJar x={jx} y={y} s={0.9} /></g>
    })}
  </g>
)

/** A message notification sliding in, like WhatsApp orders arriving on her phone. */
const Note: React.FC<{ x: number; y: number; who: string; text: string; start: number; w?: number }> = ({ x, y, who, text, start, w = 470 }) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, padding: '16px 20px', borderRadius: 18, background: 'rgba(255,255,255,0.96)', boxShadow: '0 24px 50px -24px rgba(0,0,0,0.45)', display: 'flex', gap: 14, alignItems: 'center', fontFamily, ...rise(frame, start, 30) }}>
      <div style={{ flex: 'none', width: 46, height: 46, borderRadius: 12, background: '#25d366', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={26} height={26} viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" /></svg>
      </div>
      <div>
        <div style={{ fontSize: 20, fontWeight: 700, color: F.ink }}>{who}</div>
        <div style={{ fontSize: 21, color: F.muted, marginTop: 2 }}>{text}</div>
      </div>
    </div>
  )
}

const LowerThird: React.FC<{ text: string; start: number; dark?: boolean; top?: number }> = ({ text, start, dark, top }) => {
  const frame = useCurrentFrame()
  const [name, ...rest] = text.split(' · ')
  return (
    <div style={{ position: 'absolute', left: 110, ...(top === undefined ? { bottom: 96 } : { top }), fontFamily, ...rise(frame, start, 24) }}>
      <div style={{ width: 72, height: 6, borderRadius: 3, background: F.gold, marginBottom: 18 }} />
      <div style={{ fontSize: 58, fontWeight: 800, letterSpacing: -1.5, color: dark ? '#fff' : F.ink }}>{name}</div>
      {rest.length > 0 && <div style={{ fontSize: 30, fontWeight: 600, marginTop: 6, color: dark ? 'rgba(255,255,255,0.75)' : F.muted }}>{rest.join(' · ')}</div>}
    </div>
  )
}

const FloatingWord: React.FC<{ x: number; y: number; text: string; start: number; size?: number; color?: string; font?: string }> = ({ x, y, text, start, size = 44, color = '#fff', font = fontFamily }) => {
  const frame = useCurrentFrame()
  const bob = Math.sin((frame - start) / 20) * 6
  return <div style={{ position: 'absolute', left: x, top: y + bob, fontFamily: font, fontSize: size, fontWeight: 700, color, whiteSpace: 'nowrap', ...rise(frame, start, 20) }}>{text}</div>
}

// ---- 1. The foundation at sunrise ----------------------------------------------------------------------------------

const BRICK_W = 150
const BRICK_H = 54

/** Bricks laid course by course on a slab: `missing` leaves gaps (the problem); `walls` raises the house (the end). */
const BrickWall: React.FC<{ frame: number; start: number; every: number; courses: number; missing?: number[]; x: number; y: number; perCourse?: number }> = ({ frame, start, every, courses, missing = [], x, y, perCourse = 8 }) => (
  <g>
    {Array.from({ length: courses * perCourse }, (_, i) => {
      const course = Math.floor(i / perCourse)
      const col = i % perCourse
      if (missing.includes(i)) return null
      const offset = course % 2 ? BRICK_W / 2 : 0
      const bx = x + col * (BRICK_W + 8) + offset
      const by = y - (course + 1) * (BRICK_H + 8)
      const t = arrive(frame, start + i * every, 14)
      return (
        <g key={i} opacity={t} transform={`translate(0 ${(1 - t) * -140})`}>
          <rect x={bx} y={by} width={BRICK_W} height={BRICK_H} rx={5} fill={i % 3 === 0 ? F.brickDark : F.brick} />
          <rect x={bx} y={by + BRICK_H - 10} width={BRICK_W} height={10} rx={3} fill="rgba(0,0,0,0.16)" />
        </g>
      )
    })}
  </g>
)

const Foundation: React.FC<Props & { mode: 'dawn' | 'gaps' | 'house' }> = ({ speechFrames, mode }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const sun = interpolate(frame, [0, durationInFrames], [760, 560])
  const dusk = mode === 'gaps'
  const sky = dusk ? 'linear-gradient(180deg, #141a33 0%, #3b2d4f 55%, #c46a4a 100%)' : 'linear-gradient(180deg, #1c2a52 0%, #6b4b6e 38%, #f2a65a 78%, #f7c978 100%)'
  const missing = mode === 'gaps' ? [3, 9, 12, 17, 22] : []
  const labels = ['Records', 'Planning', 'Pricing', 'Food safety', 'Structure']
  return (
    <Stage background={sky} vignette={0.45}>
      <Camera duration={durationInFrames} from={mode === 'gaps' ? 1.0 : 1.04} to={mode === 'gaps' ? 1.12 : 1.0} drift={mode === 'gaps' ? 0 : -20} origin="50% 70%">
        <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <circle cx={1380} cy={sun} r={120} fill={dusk ? '#e9805a' : '#ffd88a'} opacity={0.95} />
          <circle cx={1380} cy={sun} r={240} fill={dusk ? '#e9805a' : '#ffd88a'} opacity={0.18} />
          <Msasa x={220} y={880} s={1.25} color="#22181a" leaf={dusk ? '#22181a' : '#3a1f1d'} />
          <Msasa x={1700} y={900} s={1.4} color="#22181a" leaf={dusk ? '#22181a' : '#4a221c'} />
          <Msasa x={1460} y={880} s={0.8} color="#2a1d1d" />
          <rect x={0} y={860} width={1920} height={220} fill="#3a2a22" />
          <rect x={0} y={860} width={1920} height={18} fill="#4a372b" />
          {/* The slab. */}
          <rect x={380} y={830} width={1300} height={46} rx={4} fill="#9c948a" />
          {[430, 760, 1090, 1420, 1640].map((rx) => <rect key={rx} x={rx} y={mode === 'house' ? 470 : 600} width={10} height={mode === 'house' ? 360 : 230} fill="#5e6670" />)}
          {mode !== 'house' && <BrickWall frame={frame} start={mode === 'gaps' ? -200 : 6} every={mode === 'gaps' ? 0 : 3} courses={3} x={410} y={830} missing={missing} />}
          {mode === 'house' && (
            <g>
              {/* A finished wall: mortar behind the bricks, ends cut square. */}
              <defs><clipPath id="house-wall"><rect x={410} y={458} width={1270} height={372} /></clipPath></defs>
              <rect x={410} y={458} width={1270} height={372} fill={F.mortar} />
              <g clipPath="url(#house-wall)"><BrickWall frame={frame} start={-400} every={0} courses={6} x={331} y={830} perCourse={10} /></g>
              <path d="M360 460 L1045 250 L1730 460 Z" fill="#7a3a22" />
              <rect x={970} y={640} width={150} height={190} rx={4} fill="#3b2a22" />
              {[560, 1330].map((wx) => (
                <g key={wx}>
                  <rect x={wx} y={560} width={170} height={120} rx={4} fill="#ffd88a" stroke="#f4ede3" strokeWidth={10} />
                  <rect x={wx + 80} y={560} width={10} height={120} fill="#f4ede3" />
                </g>
              ))}
            </g>
          )}
        </svg>
        {mode === 'gaps' && labels.map((label, index) => {
          const i = missing[index]
          const course = Math.floor(i / 8)
          const col = i % 8
          const offset = course % 2 ? BRICK_W / 2 : 0
          const start = at(speechFrames, 0.12 + index * 0.13)
          const pulse = 0.6 + 0.4 * Math.abs(Math.sin((frame - start) / 14))
          return (
            <div key={label} style={{ position: 'absolute', left: 410 + col * (BRICK_W + 8) + offset, top: 830 - (course + 1) * (BRICK_H + 8), width: BRICK_W, height: BRICK_H, borderRadius: 5, border: `3px dashed rgba(242,181,68,${pulse})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily, fontSize: 23, fontWeight: 800, color: F.gold, whiteSpace: 'nowrap', ...rise(frame, start, 12) }}>
              {label}
            </div>
          )
        })}
      </Camera>
      {mode === 'dawn' && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 160, textAlign: 'center', fontFamily }}>
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: 14, color: 'rgba(255,255,255,0.85)', ...rise(frame, at(speechFrames, 0.82), 18) }}>A SMART INCUBATION STORY</div>
          <div style={{ marginTop: 18, fontSize: 150, fontWeight: 800, letterSpacing: 18, color: '#fff', textShadow: '0 20px 60px rgba(0,0,0,0.35)', ...rise(frame, at(speechFrames, 0.88), 28) }}>FOUNDATIONS</div>
        </div>
      )}
    </Stage>
  )
}

// ---- 2. Rutendo in her production room -------------------------------------------------------------------------------

const Workshop: React.FC<{ neat: boolean; frame: number }> = ({ neat, frame }) => (
  <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
    <rect width={1920} height={1080} fill={neat ? '#f3e2c7' : '#e8cfa9'} />
    {/* Window onto a msasa tree. */}
    <rect x={760} y={40} width={420} height={250} rx={10} fill="#9dc6e0" />
    <Msasa x={970} y={300} s={0.7} color="#3b2a22" leaf="#b5452a" />
    <rect x={760} y={40} width={420} height={250} rx={10} fill="none" stroke="#fff" strokeWidth={16} />
    <rect x={962} y={40} width={16} height={250} fill="#fff" />
    <Shelf x={120} y={230} w={560} jars={neat ? 9 : 6} neat={neat} frame={frame} />
    <Shelf x={120} y={420} w={560} jars={neat ? 9 : 4} neat={neat} frame={frame} start={8} />
    {/* The roaster: a drum on a stand, steam rising. */}
    <g transform="translate(1420 640)">
      <rect x={-150} y={-110} width={300} height={190} rx={95} fill="#5d6873" />
      <rect x={-120} y={70} width={20} height={150} fill="#3b434c" />
      <rect x={100} y={70} width={20} height={150} fill="#3b434c" />
      <circle cx={0} cy={-15} r={40} fill="#3b434c" />
      {[0, 1, 2].map((i) => <path key={i} d={`M${-40 + i * 40} -130 q 20 -40 0 -80 q -20 -40 0 -80`} stroke="rgba(255,255,255,0.55)" strokeWidth={8} fill="none" opacity={0.4 + 0.4 * Math.abs(Math.sin(frame / 25 + i))} transform={`translate(0 ${-((frame + i * 20) % 60) / 3})`} />)}
    </g>
    {neat && (
      <g transform="translate(1060 640)">
        <rect x={-110} y={-80} width={220} height={150} rx={75} fill="#6e7a86" />
        <rect x={-90} y={60} width={16} height={130} fill="#4a525b" />
        <rect x={74} y={60} width={16} height={130} fill="#4a525b" />
      </g>
    )}
    <rect x={0} y={860} width={1920} height={220} fill={neat ? '#c7a77d' : '#b9946a'} />
    <rect x={0} y={850} width={1920} height={22} fill="#8a5a33" />
  </svg>
)

const RutendoScene: React.FC<Props> = ({ speechFrames, caption }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  return (
    <Stage background="#e8cfa9" vignette={0.3}>
      <Camera duration={durationInFrames} from={1.0} to={1.05} drift={14}>
        <Workshop neat={false} frame={frame} />
        <div style={{ position: 'absolute', left: 640, top: 250, width: 640, height: 832, ...rise(frame, 4, 40) }}><Rutendo /></div>
      </Camera>
      <Note x={1330} y={130} who="Mai Tino" text="2 jars please, the big ones 🙏" start={at(speechFrames, 0.28)} />
      <Note x={1330} y={250} who="Tuck shop, Mbare" text="Can we get 12 jars by Friday?" start={at(speechFrames, 0.36)} />
      <Note x={1330} y={370} who="Office canteen, Avondale" text="Do you deliver? We need 20 a week" start={at(speechFrames, 0.44)} />
      {caption && <LowerThird text={caption} start={at(speechFrames, 0.05)} />}
    </Stage>
  )
}

// ---- 3. The exercise book at night ------------------------------------------------------------------------------------

const NotebookScene: React.FC<Props> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const lines = [
    ['Mon', '12 jars', '$48'],
    ['Tue', 'Mai Tino 2 jars', 'owes'],
    ['Wed', 'nuts 25kg', '$60?'],
    ['Thu', 'jars + lids', '$22'],
    ['Fri', 'Mbare 12 jars', '$?'],
    ['', 'TOTAL', '$1 2??'],
  ]
  return (
    <Stage background="radial-gradient(circle at 46% 40%, #3a2a1f 0%, #1a130f 55%, #0b0907 100%)" vignette={0.55}>
      <Camera duration={durationInFrames} from={1.02} to={1.1} drift={-10}>
        {/* The exercise book, open on the table. */}
        <div style={{ position: 'absolute', left: 420, top: 150, width: 900, height: 700, rotate: '-4deg', background: '#fbf7ec', borderRadius: 10, boxShadow: '0 40px 80px rgba(0,0,0,0.6)', backgroundImage: 'repeating-linear-gradient(#fbf7ec 0 58px, #b9cbe0 58px 60px)', ...rise(frame, 0, 30) }}>
          <div style={{ position: 'absolute', left: 90, top: 0, bottom: 0, width: 3, background: '#e6a1a1' }} />
          <div style={{ position: 'absolute', left: 450, top: 0, bottom: 0, width: 6, background: 'rgba(0,0,0,0.08)' }} />
          {lines.map(([dayName, what, amount], index) => {
            const start = at(speechFrames, 0.04 + index * 0.06)
            const crossed = index === 3 || index === 5
            return (
              <div key={index} style={{ position: 'absolute', left: 110, top: 66 + index * 60, width: 760, display: 'flex', gap: 28, fontFamily: hand, fontSize: 44, fontWeight: 700, color: '#25305e', opacity: arrive(frame, start, 10) }}>
                <span style={{ width: 80 }}>{dayName}</span>
                <span style={{ flex: 1 }}>{what}</span>
                <span style={{ position: 'relative' }}>
                  {amount}
                  {crossed && <span style={{ position: 'absolute', left: -10, right: -10, top: '50%', height: 5, background: '#b03a2e', scale: `${arrive(frame, start + 18, 12)} 1`, transformOrigin: 'left' }} />}
                </span>
              </div>
            )
          })}
        </div>
        {/* A biscuit tin of receipts, a calculator, and her phone. */}
        <div style={{ position: 'absolute', left: 1360, top: 520, width: 330, height: 250, borderRadius: 28, background: '#c0392b', boxShadow: '0 30px 60px rgba(0,0,0,0.6)', rotate: '6deg', ...rise(frame, 6, 30) }}>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{ position: 'absolute', left: 30 + i * 60, top: -40 - (i % 2) * 20, width: 90, height: 120, background: '#f4f1e8', rotate: `${(i - 1.5) * 12}deg`, borderRadius: 4 }} />)}
          <div style={{ position: 'absolute', inset: 18, borderRadius: 18, border: '6px solid #f2b544' }} />
        </div>
        <div style={{ position: 'absolute', left: 250, top: 640, width: 150, height: 220, borderRadius: 16, background: '#2b2f36', rotate: '-12deg', padding: 14, boxShadow: '0 30px 60px rgba(0,0,0,0.6)', ...rise(frame, 8, 30) }}>
          <div style={{ height: 50, borderRadius: 6, background: '#9fb59a', fontFamily, fontSize: 28, textAlign: 'right', padding: '8px 10px', color: '#1b2a1b' }}>1 2??</div>
          <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>{Array.from({ length: 16 }, (_, i) => <div key={i} style={{ height: 22, borderRadius: 4, background: '#444a53' }} />)}</div>
        </div>
        <div style={{ position: 'absolute', left: 1430, top: 150, width: 230, height: 420, borderRadius: 30, background: '#111', padding: 10, rotate: '8deg', boxShadow: '0 30px 60px rgba(0,0,0,0.6)', ...rise(frame, 10, 30) }}>
          <div style={{ width: '100%', height: '100%', borderRadius: 22, background: '#fff', overflow: 'hidden', fontFamily }}>
            <div style={{ background: '#008069', color: '#fff', padding: '30px 14px 10px', fontSize: 18, fontWeight: 700 }}>Chats</div>
            {['Orders · Harare', 'Mai Tino', 'Supplier — nuts', 'Tuck shop Mbare', 'Canteen Avondale', 'Family'].map((chat, i) => (
              <div key={chat} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 10px', borderBottom: '1px solid #eee' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: ['#f2b544', '#1f7a4d', '#7c3aed', '#c0392b', '#2d5b8a', '#999'][i] }} />
                <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: '#222' }}>{chat}</div>
                <div style={{ minWidth: 26, padding: '2px 6px', borderRadius: 10, background: '#25d366', color: '#fff', fontSize: 12, fontWeight: 700, textAlign: 'center' }}>{[143, 9, 27, 14, 6, 52][i]}</div>
              </div>
            ))}
          </div>
        </div>
      </Camera>
      <FloatingWord x={110} y={40} text="Profit last month?" start={at(speechFrames, 0.42)} color={F.gold} />
      <FloatingWord x={1440} y={610} text="Best-selling jar?" start={at(speechFrames, 0.55)} color={F.gold} />
      <FloatingWord x={700} y={930} text="Who still owes me?" start={at(speechFrames, 0.66)} color={F.gold} />
      {/* The lamp's warm pool of light. */}
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, rgba(255,200,120,0.18), transparent 50%)', pointerEvents: 'none' }} />
    </Stage>
  )
}

// ---- 4. The buyer's checklist ----------------------------------------------------------------------------------------

const BuyerScene: React.FC<Props> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const items = ['12 months of financial records', 'A written business plan', 'Food-safety certificate', 'Proof you can supply at scale']
  return (
    <Stage background="linear-gradient(160deg, #2a3350 0%, #161b2c 100%)" vignette={0.45}>
      <Camera duration={durationInFrames} from={1.0} to={1.05} drift={10}>
        <div style={{ position: 'absolute', left: 120, top: 260, width: 640, height: 832, ...rise(frame, 4, 40) }}><Rutendo prop="none" smile={0.15} /></div>
        <div style={{ position: 'absolute', left: 860, top: 150, width: 860, padding: '56px 64px', borderRadius: 22, background: '#fbf8f2', boxShadow: '0 50px 100px -30px rgba(0,0,0,0.65)', rotate: '-2deg', fontFamily, ...rise(frame, 8, 40) }}>
          <div style={{ fontSize: 24, fontWeight: 700, letterSpacing: 6, color: F.muted }}>SUPPLIER ONBOARDING</div>
          <div style={{ marginTop: 12, fontSize: 54, fontWeight: 800, letterSpacing: -1.2, color: F.ink }}>Before we can list you</div>
          <div style={{ marginTop: 36, display: 'flex', flexDirection: 'column', gap: 26 }}>
            {items.map((item, index) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 22, fontSize: 36, fontWeight: 600, color: F.ink, ...rise(frame, at(speechFrames, 0.2 + index * 0.12), 16) }}>
                <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 8, border: `4px solid ${F.brick}` }} />
                {item}
              </div>
            ))}
          </div>
        </div>
      </Camera>
    </Stage>
  )
}

// ---- 5. The incubator, buried in admin -------------------------------------------------------------------------------

const Card: React.FC<{ x: number; y: number; start: number; color: string; badge: string; title: string; note: string; rotate?: number }> = ({ x, y, start, color, badge, title, note, rotate = 0 }) => {
  const frame = useCurrentFrame()
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 520, padding: '20px 24px', borderRadius: 18, background: '#fff', display: 'flex', gap: 18, alignItems: 'center', rotate: `${rotate}deg`, boxShadow: '0 30px 60px -30px rgba(0,0,0,0.55)', fontFamily, ...rise(frame, start, 30) }}>
      <div style={{ flex: 'none', width: 62, height: 62, borderRadius: 14, background: color, color: '#fff', fontWeight: 800, fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{badge}</div>
      <div>
        <div style={{ fontSize: 25, fontWeight: 700, color: F.ink }}>{title}</div>
        <div style={{ fontSize: 22, color: '#b03a2e', fontWeight: 600, marginTop: 4 }}>{note}</div>
      </div>
    </div>
  )
}

const DESK_TOP = 900

const Desk: React.FC<{ frame: number; clean: boolean }> = ({ frame, clean }) => (
  <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
    <rect x={0} y={DESK_TOP} width={1920} height={1080 - DESK_TOP} fill={clean ? '#b98a5c' : '#a77a4f'} />
    <rect x={0} y={DESK_TOP - 10} width={1920} height={20} fill="#7d5733" />
    {!clean && [0, 1, 2].map((stack) => (
      <g key={stack} transform={`translate(${200 + stack * 230} ${DESK_TOP - 200})`}>
        {Array.from({ length: 6 - stack }, (_, i) => <rect key={i} x={(i % 2) * 8} y={190 - i * 30} width={180} height={26} rx={4} fill={['#2d5b8a', '#c0392b', '#f2b544', '#1f7a4d'][(i + stack) % 4]} opacity={arrive(frame, i * 2 + stack * 4, 10)} />)}
      </g>
    ))}
  </svg>
)

const IncubatorScene: React.FC<Props & { after?: boolean }> = ({ speechFrames, after = false }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  return (
    <Stage background={after ? '#eef1f6' : '#d9dde6'} vignette={0.3}>
      <Camera duration={durationInFrames} from={1.0} to={1.05} drift={after ? -12 : 12}>
        {/* A window and a wall planner, so the office reads as a room. */}
        <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
          <rect x={after ? 40 : 120} y={after ? 120 : 330} width={after ? 300 : 380} height={after ? 240 : 300} rx={10} fill={after ? '#bcdcf0' : '#a9c4d6'} />
          <Msasa x={after ? 190 : 310} y={after ? 360 : 630} s={after ? 0.48 : 0.6} color="#3b2a22" leaf={after ? '#b5452a' : '#4d3a30'} />
          <rect x={after ? 40 : 120} y={after ? 120 : 330} width={after ? 300 : 380} height={after ? 240 : 300} rx={10} fill="none" stroke="#fff" strokeWidth={14} />
        </svg>
        <div style={{ position: 'absolute', left: after ? 300 : 860, top: 250, width: 560, height: 728, ...rise(frame, 4, 40) }}><Tatenda prop="laptop" smile={after ? 0.8 : 0.1} /></div>
        <Desk frame={frame} clean={after} />
      </Camera>
      {!after && (
        <>
          <Card x={1300} y={120} start={at(speechFrames, 0.18)} color="#25d366" badge="WA" title="Cohort 2026 updates" note="83 unread messages" rotate={2} />
          <Card x={1330} y={290} start={at(speechFrames, 0.3)} color="#16a34a" badge="XLS" title="applications_FINAL_v3.xlsx" note="Which version is current?" rotate={-2} />
          <Card x={1290} y={460} start={at(speechFrames, 0.42)} color="#2563eb" badge="@" title="RE: Progress report for the quarter?" note="Due on Friday" rotate={1.5} />
          <Card x={140} y={110} start={at(speechFrames, 0.54)} color="#ef4444" badge="PDF" title="Growth plan (signed scan).pdf" note="Saved on someone's laptop" rotate={-1.5} />
        </>
      )}
      {after && (
        <div style={{ position: 'absolute', left: 980, top: 170, width: 780, padding: 34, borderRadius: 24, background: '#fff', boxShadow: '0 50px 100px -40px rgba(21,18,31,0.5)', fontFamily, ...rise(frame, 10, 40) }}>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 4, color: F.purple }}>IMPACT REPORT</div>
          <div style={{ fontSize: 44, fontWeight: 800, color: F.ink, marginTop: 6 }}>Nhimbe Growth Programme</div>
          <div style={{ display: 'flex', gap: 16, marginTop: 26 }}>
            {[['Support delivered', '42'], ['Revenue growth', '+31%'], ['Jobs created', '19']].map(([label, value], i) => (
              <div key={label} style={{ flex: 1, padding: 20, borderRadius: 16, background: '#f5f3ff', ...rise(frame, at(speechFrames, 0.1 + i * 0.1), 16) }}>
                <div style={{ fontSize: 40, fontWeight: 800, color: F.purple }}>{value}</div>
                <div style={{ fontSize: 20, color: F.muted, marginTop: 4 }}>{label}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: 170, marginTop: 28 }}>
            {[40, 52, 58, 70, 82, 96, 110, 130].map((h, i) => <div key={i} style={{ flex: 1, height: h * arrive(frame, at(speechFrames, 0.3) + i * 3, 14), borderRadius: 8, background: i === 7 ? F.purple : '#c4b5fd' }} />)}
          </div>
          <div style={{ marginTop: 24, display: 'inline-flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderRadius: 999, background: '#ecfdf5', color: '#047857', fontSize: 24, fontWeight: 700, ...rise(frame, at(speechFrames, 0.65), 16) }}>✓ Exported and sent · 2 minutes</div>
        </div>
      )}
      {/* An illustrative report, not real figures: flagged so nobody reads it as data. */}
      {after && <div style={{ position: 'absolute', right: 40, bottom: 24, fontFamily, fontSize: 18, color: F.muted }}>Illustration</div>}
    </Stage>
  )
}

// ---- 7. Nine months later ----------------------------------------------------------------------------------------------

const AfterScene: React.FC<Props> = ({ speechFrames, caption }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const bars = [3100, 3150, 3300, 3600, 3950, 4400, 4900, 5400]
  return (
    <Stage background="#f3e2c7" vignette={0.25}>
      <Camera duration={durationInFrames} from={1.04} to={1.0} drift={-14}>
        <Workshop neat frame={frame} />
        {/* The food-safety certificate on the wall. */}
        <div style={{ position: 'absolute', left: 760, top: 150, width: 300, padding: '22px 24px', background: '#fffdf7', border: `8px solid ${F.gold}`, fontFamily, textAlign: 'center', boxShadow: '0 20px 40px -20px rgba(0,0,0,0.4)', ...rise(frame, at(speechFrames, 0.78), 20) }}>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: 3, color: F.muted }}>FOOD-SAFETY AUDIT</div>
          <div style={{ fontSize: 40, fontWeight: 800, color: F.green, marginTop: 4 }}>Passed ✓</div>
        </div>
        <div style={{ position: 'absolute', left: 140, top: 612, width: 360, height: 468, ...rise(frame, 6, 30) }}><Person hair="hairnet" apron={F.green} top="#f3efe7" prop="jar" phase={20} skin="#4e2f20" /></div>
        <div style={{ position: 'absolute', left: 1500, top: 612, width: 360, height: 468, ...rise(frame, 10, 30) }}><Person hair="hairnet" apron={F.green} top="#f3efe7" prop="none" phase={55} skin="#62402c" earrings /></div>
        <div style={{ position: 'absolute', left: 620, top: 300, width: 600, height: 780, ...rise(frame, 2, 40) }}><Rutendo prop="laptop" smile={0.85} /></div>
      </Camera>
      {/* Her monthly revenue, in US dollars, as she records it on the platform. */}
      <div style={{ position: 'absolute', left: 1240, top: 130, width: 560, padding: 28, borderRadius: 22, background: '#fff', boxShadow: '0 40px 80px -40px rgba(21,18,31,0.5)', fontFamily, ...rise(frame, at(speechFrames, 0.3), 30) }}>
        <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: 3, color: F.muted }}>MONTHLY REVENUE · US$</div>
        <div style={{ fontSize: 50, fontWeight: 800, color: F.ink, marginTop: 4 }}>US$5,400</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150, marginTop: 16 }}>
          {bars.map((value, i) => <div key={i} style={{ flex: 1, height: (value / 5400) * 150 * arrive(frame, at(speechFrames, 0.35) + i * 3, 14), borderRadius: 6, background: i === bars.length - 1 ? F.green : '#a7d7bd' }} />)}
        </div>
      </div>
      {caption && <LowerThird text={caption} start={4} top={70} />}
    </Stage>
  )
}

// ---- 8. Ready: the records sent the same afternoon -------------------------------------------------------------------

const ReadyScene: React.FC<Props> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const sent = at(speechFrames, 0.5)
  const pressed = interpolate(frame, [sent - 6, sent, sent + 6], [1, 0.92, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <Stage background="linear-gradient(160deg, #f6e7cf 0%, #eed3a8 100%)" vignette={0.25}>
      <Camera duration={durationInFrames} from={1.0} to={1.06} drift={8}>
        <div style={{ position: 'absolute', left: 1280, top: 300, width: 600, height: 780, ...rise(frame, 4, 40) }}><Rutendo prop="none" smile={0.8} /></div>
        <div style={{ position: 'absolute', left: 140, top: 150, width: 1100, borderRadius: 24, background: '#fff', boxShadow: '0 50px 100px -40px rgba(21,18,31,0.55)', overflow: 'hidden', fontFamily, ...rise(frame, 6, 40) }}>
          <div style={{ background: '#f1f3f6', padding: '18px 28px', fontSize: 24, fontWeight: 700, color: F.ink }}>New message</div>
          {[['To', 'Supplier onboarding'], ['Subject', 'Nzungu Foods: records and business plan']].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', gap: 20, padding: '18px 28px', borderBottom: '1px solid #eceef2', fontSize: 26 }}>
              <span style={{ width: 110, color: F.muted }}>{k}</span>
              <span style={{ color: F.ink, fontWeight: 600 }}>{v}</span>
            </div>
          ))}
          <div style={{ padding: '22px 28px', fontSize: 26, color: F.ink, lineHeight: 1.5 }}>Good afternoon. As requested, please find our last 12 months of figures and our business plan attached. Kind regards, Rutendo</div>
          <div style={{ display: 'flex', gap: 16, padding: '0 28px 22px' }}>
            {['Nzungu Foods: 12-month report.pdf', 'Business plan 2027.pdf'].map((file, i) => (
              <div key={file} style={{ padding: '14px 18px', borderRadius: 12, background: '#fef2f2', color: '#b91c1c', fontSize: 22, fontWeight: 700, ...rise(frame, at(speechFrames, 0.15 + i * 0.1), 16) }}>PDF · {file}</div>
            ))}
          </div>
          <div style={{ padding: '0 28px 28px' }}>
            <div style={{ display: 'inline-flex', padding: '16px 38px', borderRadius: 999, background: frame >= sent ? F.green : '#2563eb', color: '#fff', fontSize: 28, fontWeight: 800, scale: String(pressed) }}>{frame >= sent ? 'Sent ✓' : 'Send'}</div>
          </div>
        </div>
      </Camera>
    </Stage>
  )
}

// ---- 10. Across Zimbabwe -------------------------------------------------------------------------------------------------

const PLACES: { place: string; work: string; bg: string; person: React.ReactNode }[] = [
  { place: 'Goromonzi', work: 'Horticulture', bg: '#d9ead0', person: <Person hair="hat" top="#6b8e3a" prop="greens" skin="#4a2c1d" beard phase={5} /> },
  { place: 'Bulawayo', work: 'Metal fabrication', bg: '#dfe4ea', person: <Person hair="hardhat" top="#1f4e79" prop="wrench" skin="#563422" phase={15} /> },
  { place: 'Mutare', work: 'Tailoring', bg: '#f3dcd3', person: <Person hair="puff" top="#c0392b" prop="fabric" earrings skin="#62402c" phase={25} /> },
  { place: 'Gweru', work: 'Solar installation', bg: '#dde6f2', person: <Person hair="cap" top="#2b6f6a" prop="panel" skin="#4e2f20" phase={35} /> },
  { place: 'Chinhoyi', work: 'Poultry', bg: '#f4e6c8', person: <Person hair="doek" doek={['#7c3aed', '#f2b544', '#1f7a4d']} top="#e9e2d4" prop="egg" earrings skin="#5a3726" phase={45} /> },
]

const MontageScene: React.FC<Props> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const { durationInFrames } = useVideoConfig()
  const houseAt = at(speechFrames, 0.82)
  const panels = PLACES.map((entry, index) => ({ ...entry, start: 2 + index * Math.round((houseAt - 10) / PLACES.length) }))
  if (frame >= houseAt) {
    return (
      <AbsoluteFill style={{ opacity: arrive(frame, houseAt, 14) }}>
        <Foundation speechFrames={speechFrames} mode="house" />
      </AbsoluteFill>
    )
  }
  return (
    <Stage background={F.clay} vignette={0.2}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
        {panels.map((panel) => {
          const t = arrive(frame, panel.start, 18)
          return (
            <div key={panel.place} style={{ position: 'relative', flex: t, minWidth: 0, background: panel.bg, overflow: 'hidden', borderRight: '4px solid #fff' }}>
              <div style={{ position: 'absolute', left: '50%', bottom: 0, width: 420, height: 546, marginLeft: -210, scale: String(0.9 + 0.1 * t) }}>{panel.person}</div>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily, opacity: t }}>
                <div style={{ fontSize: 50, fontWeight: 800, color: F.ink, letterSpacing: -1 }}>{panel.place}</div>
                <div style={{ fontSize: 26, fontWeight: 600, color: F.muted, marginTop: 6 }}>{panel.work}</div>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, background: `linear-gradient(90deg, ${F.green}, ${F.gold}, ${F.brick})`, opacity: arrive(frame, 20, 30) }} />
      <AbsoluteFill style={{ pointerEvents: 'none', opacity: interpolate(frame, [durationInFrames - 10, durationInFrames], [0, 0], { extrapolateLeft: 'clamp' }) }} />
    </Stage>
  )
}

/** The stand-in for one live-action scene. */
// The real shoot replaces the stand-ins scene by scene: public/footage/<motif>.mp4 (16:9, at least as long as the scene)
// plays instead of the motion graphic, under the same caption. Re-render and the cut picks it up.
const footageFor = (motif: Motif) => (getStaticFiles().some((file) => file.name === `footage/${motif}.mp4`) ? `footage/${motif}.mp4` : null)

const Footage: React.FC<{ src: string; caption?: string }> = ({ src, caption }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Video src={staticFile(src)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    {caption && <LowerThird text={caption} start={8} />}
  </AbsoluteFill>
)

export const StoryScene: React.FC<Props & { motif: Motif }> = ({ motif, speechFrames, caption }) => {
  const footage = footageFor(motif)
  if (footage) return <Footage src={footage} caption={caption} />
  switch (motif) {
    case 'foundation': return <Foundation speechFrames={speechFrames} mode="dawn" />
    case 'gaps': return <Foundation speechFrames={speechFrames} mode="gaps" />
    case 'rutendo': return <RutendoScene speechFrames={speechFrames} caption={caption} />
    case 'notebook': return <NotebookScene speechFrames={speechFrames} />
    case 'buyer': return <BuyerScene speechFrames={speechFrames} />
    case 'incubator': return <IncubatorScene speechFrames={speechFrames} />
    case 'incubator-after': return <IncubatorScene speechFrames={speechFrames} after />
    case 'after': return <AfterScene speechFrames={speechFrames} caption={caption} />
    case 'ready': return <ReadyScene speechFrames={speechFrames} />
    case 'montage': return <MontageScene speechFrames={speechFrames} />
  }
}
