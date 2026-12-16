import { useCurrentFrame } from 'remotion'
import { F } from './look'

// The film's people, drawn flat and warm: Zimbabwean faces, clothes and work. Waist-up, in a 400 × 520 box, so a
// scene can place and scale them freely. Each blinks and breathes a little so a held shot stays alive.

export type Hair = 'doek' | 'short' | 'cap' | 'hardhat' | 'hairnet' | 'hat' | 'puff'
export type Prop = 'jar' | 'laptop' | 'phone' | 'tablet' | 'none' | 'greens' | 'egg' | 'fabric' | 'panel' | 'wrench'

export type PersonProps = {
  skin?: string
  top?: string
  apron?: string | null
  hair?: Hair
  doek?: [string, string, string]
  glasses?: boolean
  earrings?: boolean
  beard?: boolean
  prop?: Prop
  smile?: number
  /** Frames of offset, so people in one scene do not blink together. */
  phase?: number
  lanyard?: boolean
}

const Eyes: React.FC<{ blink: boolean; glasses?: boolean }> = ({ blink, glasses }) => (
  <g>
    {[176, 224].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy={192} rx={7} ry={blink ? 1.2 : 8.5} fill="#1b100b" />
        {!blink && <circle cx={x + 2.5} cy={189} r={2.2} fill="#fff" opacity={0.85} />}
      </g>
    ))}
    {glasses && (
      <g fill="none" stroke="#1b1720" strokeWidth={4}>
        <rect x={156} y={177} width={40} height={30} rx={9} />
        <rect x={204} y={177} width={40} height={30} rx={9} />
        <path d="M196 191h8" />
      </g>
    )}
  </g>
)

const Doek: React.FC<{ colors: [string, string, string] }> = ({ colors: [base, band, accent] }) => (
  <g>
    <defs>
      <pattern id={`doek-${base.slice(1)}`} width={26} height={26} patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <rect width={26} height={26} fill={base} />
        <rect width={26} height={7} y={4} fill={band} />
        <circle cx={13} cy={19} r={3.4} fill={accent} />
      </pattern>
    </defs>
    {/* The wrap: rises high above the head, folds across the forehead, a knot of two "petals" at the front. */}
    <path d="M124 176 C116 120 140 60 200 52 C262 46 290 110 278 176 C252 150 150 150 124 176 Z" fill={`url(#doek-${base.slice(1)})`} />
    <path d="M130 172 C160 146 242 146 272 172 C268 158 262 150 256 146 C226 132 172 132 144 146 C138 150 133 160 130 172 Z" fill={band} opacity={0.9} />
    {/* The knot: two full "petals" of cloth tied at the front. */}
    <path d="M200 86 C150 30 112 70 150 104 C166 118 188 108 200 92 Z" fill={base} stroke={band} strokeWidth={5} strokeLinejoin="round" />
    <path d="M200 86 C250 26 292 66 252 104 C236 118 212 108 200 92 Z" fill={base} stroke={band} strokeWidth={5} strokeLinejoin="round" />
    <path d="M160 80 C172 74 184 80 192 88 M240 78 C228 72 216 78 208 88" stroke={accent} strokeWidth={4} fill="none" strokeLinecap="round" />
    <ellipse cx={200} cy={92} rx={15} ry={13} fill={band} />
  </g>
)

const HairShape: React.FC<{ hair: Hair; doek: [string, string, string] }> = ({ hair, doek }) => {
  switch (hair) {
    case 'doek': return <Doek colors={doek} />
    case 'short': return <path d="M130 186 C124 128 160 104 200 104 C244 104 278 128 270 186 C262 160 246 142 200 140 C156 142 138 160 130 186 Z" fill="#17100c" />
    case 'puff': return (
      <g fill="#17100c">
        <circle cx={200} cy={108} r={66} />
        <path d="M128 186 C124 140 150 120 200 120 C250 120 276 140 272 186 C262 160 240 148 200 148 C160 148 138 160 128 186 Z" />
      </g>
    )
    case 'cap': return (
      <g>
        <path d="M128 168 C126 112 164 96 200 96 C238 96 274 112 272 168 Z" fill="#1f4e79" />
        <path d="M200 168 C240 162 290 166 318 176 C300 186 250 182 200 178 Z" fill="#173a5a" />
        <circle cx={200} cy={98} r={6} fill="#173a5a" />
      </g>
    )
    case 'hardhat': return (
      <g>
        <path d="M126 170 C124 108 166 90 200 90 C236 90 278 108 274 170 Z" fill="#f2b544" />
        <rect x={114} y={164} width={172} height={14} rx={7} fill="#d99a26" />
        <rect x={194} y={92} width={12} height={76} rx={6} fill="#ffd27a" opacity={0.8} />
      </g>
    )
    case 'hairnet': return (
      <g>
        <path d="M126 180 C118 120 156 92 200 92 C246 92 284 120 274 180 C252 156 150 156 126 180 Z" fill="#e8eef5" />
        <path d="M126 180 C118 120 156 92 200 92 C246 92 284 120 274 180" fill="none" stroke="#c9d4e0" strokeWidth={3} strokeDasharray="5 6" />
      </g>
    )
    case 'hat': return (
      <g>
        <ellipse cx={200} cy={158} rx={130} ry={22} fill="#c9a66b" />
        <path d="M140 158 C140 104 170 90 200 90 C230 90 260 104 260 158 Z" fill="#d8b77b" />
        <rect x={140} y={140} width={120} height={14} fill="#8a5a2b" />
      </g>
    )
  }
}

const PropShape: React.FC<{ prop: Prop; skin: string }> = ({ prop, skin }) => {
  const hands = (y: number) => (
    <g fill={skin}>
      <ellipse cx={152} cy={y} rx={24} ry={20} />
      <ellipse cx={248} cy={y} rx={24} ry={20} />
    </g>
  )
  switch (prop) {
    case 'jar': return (
      <g>
        <rect x={160} y={350} width={80} height={104} rx={14} fill="#f6efe6" opacity={0.95} />
        <rect x={166} y={372} width={68} height={76} rx={10} fill="#a0632e" />
        <rect x={156} y={336} width={88} height={22} rx={6} fill="#c0392b" />
        <rect x={166} y={392} width={68} height={34} rx={4} fill={F.cream} />
        <text x={200} y={414} textAnchor="middle" fontSize={15} fontWeight={800} fill={F.green} fontFamily="Inter, sans-serif">Nzungu</text>
        {hands(446)}
      </g>
    )
    case 'laptop': return (
      <g>
        <path d="M110 470 L130 382 L270 382 L290 470 Z" fill="#2b2f3a" />
        <path d="M138 392 L262 392 L276 458 L124 458 Z" fill="#7c3aed" opacity={0.85} />
        <rect x={92} y={466} width={216} height={14} rx={6} fill="#1d212b" />
        {hands(472)}
      </g>
    )
    case 'tablet': return (
      <g>
        <rect x={150} y={360} width={100} height={130} rx={12} fill="#1d212b" />
        <rect x={158} y={370} width={84} height={110} rx={6} fill="#ede9fe" />
        <rect x={166} y={384} width={50} height={8} rx={4} fill="#7c3aed" />
        <rect x={166} y={400} width={68} height={6} rx={3} fill="#c4b5fd" />
        <rect x={166} y={412} width={60} height={6} rx={3} fill="#c4b5fd" />
        {hands(440)}
      </g>
    )
    case 'phone': return (
      <g>
        <rect x={176} y={380} width={48} height={90} rx={9} fill="#1d212b" />
        <rect x={181} y={388} width={38} height={72} rx={4} fill="#00a884" opacity={0.85} />
        {hands(440)}
      </g>
    )
    case 'greens': return (
      <g>
        <ellipse cx={200} cy={440} rx={92} ry={30} fill="#7a4b26" />
        {[-60, -30, 0, 30, 60].map((dx, i) => <ellipse key={dx} cx={200 + dx} cy={400 + (i % 2) * 10} rx={30} ry={40} fill={i % 2 ? '#2f8f4e' : '#3fa75d'} />)}
        {hands(440)}
      </g>
    )
    case 'egg': return (
      <g>
        <rect x={130} y={410} width={140} height={50} rx={8} fill="#c9a77a" />
        {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={152 + i * 32} cy={410} rx={13} ry={17} fill="#f7ead6" />)}
        {hands(438)}
      </g>
    )
    case 'fabric': return (
      <g>
        <path d="M110 400 C160 380 240 420 290 396 L296 470 C240 490 160 456 104 476 Z" fill="#c0392b" />
        <path d="M110 400 C160 380 240 420 290 396" stroke="#f2b544" strokeWidth={8} fill="none" />
        <path d="M108 436 C160 418 240 456 294 432" stroke="#1f7a4d" strokeWidth={8} fill="none" />
        {hands(440)}
      </g>
    )
    case 'panel': return (
      <g>
        <rect x={120} y={360} width={160} height={110} rx={6} fill="#1e3a5f" />
        {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={126 + c * 38} y={366 + r * 34} width={34} height={30} fill="#2f5d8f" />))}
        {hands(470)}
      </g>
    )
    case 'wrench': return (
      <g>
        <rect x={192} y={360} width={16} height={110} rx={6} fill="#9aa4b1" transform="rotate(-25 200 415)" />
        {hands(430)}
      </g>
    )
    case 'none': return null
  }
}

export const Person: React.FC<PersonProps> = ({
  skin = F.skin, top = '#f4f1ea', apron = null, hair = 'short', doek = ['#e39b2d', '#1f6f78', '#c0392b'],
  glasses = false, earrings = false, beard = false, prop = 'none', smile = 0.6, phase = 0, lanyard = false,
}) => {
  const frame = useCurrentFrame() + phase
  const blink = frame % 110 < 4
  const breathe = 1 + Math.sin(frame / 22) * 0.006
  const shade = F.skinShade
  return (
    <svg viewBox="0 0 400 520" width="100%" height="100%" style={{ overflow: 'visible' }}>
      <g style={{ transformOrigin: '200px 520px', scale: `1 ${breathe}` }}>
        {/* Braids behind the shoulders, under a doek. */}
        {hair === 'doek' && (
          <g fill="#17100c">
            {[144, 160, 240, 256].map((x, i) => <rect key={x} x={x} y={200} width={12} height={i % 3 ? 116 : 132} rx={6} />)}
          </g>
        )}
        {/* Torso and shoulders. */}
        <path d="M70 520 C70 380 110 318 200 312 C290 318 330 380 330 520 Z" fill={top} />
        <path d="M70 520 C70 380 110 318 200 312 C290 318 330 380 330 520" fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth={4} />
        {apron && (
          <g>
            <path d="M128 520 L136 360 C160 350 240 350 264 360 L272 520 Z" fill={apron} />
            <path d="M150 360 L180 286 M250 360 L220 286" stroke={apron} strokeWidth={10} strokeLinecap="round" />
            <rect x={168} y={430} width={64} height={40} rx={6} fill="rgba(255,255,255,0.12)" />
          </g>
        )}
        {lanyard && (
          <g>
            <path d="M172 314 L196 400 L204 400 L228 314" stroke="#7c3aed" strokeWidth={7} fill="none" />
            <rect x={184} y={398} width={32} height={42} rx={5} fill="#fff" />
            <rect x={190} y={406} width={20} height={6} rx={3} fill="#7c3aed" />
          </g>
        )}
        {/* Neck and head. */}
        <rect x={176} y={236} width={48} height={82} rx={20} fill={shade} />
        <ellipse cx={133} cy={198} rx={11} ry={17} fill={shade} />
        <ellipse cx={267} cy={198} rx={11} ry={17} fill={shade} />
        <ellipse cx={200} cy={190} rx={68} ry={80} fill={skin} />
        <ellipse cx={182} cy={160} rx={30} ry={22} fill={F.skinLight} opacity={0.45} />
        <HairShape hair={hair} doek={doek} />
        {/* Face. */}
        <path d="M162 172 q14 -9 28 -2 M210 170 q14 -7 28 2" stroke="#1b100b" strokeWidth={4.5} strokeLinecap="round" fill="none" />
        <Eyes blink={blink} glasses={glasses} />
        <path d="M197 200 q-7 16 -2 22 q5 4 12 0" stroke={shade} strokeWidth={4} strokeLinecap="round" fill="none" />
        <path d={`M178 238 q22 ${8 + smile * 12} 44 0`} stroke="#6e2f24" strokeWidth={6} strokeLinecap="round" fill={smile > 0.5 ? '#8e4a3a' : 'none'} />
        {beard && <path d="M150 220 C156 268 244 268 250 220 C240 252 160 252 150 220 Z" fill="#17100c" opacity={0.9} />}
        {earrings && (
          <g fill="none" stroke={F.gold} strokeWidth={4}>
            <circle cx={133} cy={226} r={10} />
            <circle cx={267} cy={226} r={10} />
          </g>
        )}
        <PropShape prop={prop} skin={skin} />
      </g>
    </svg>
  )
}

/** Rutendo: the film's entrepreneur. */
export const Rutendo: React.FC<{ prop?: Prop; phase?: number; smile?: number }> = ({ prop = 'jar', phase = 0, smile = 0.7 }) => (
  <Person hair="doek" doek={['#e39b2d', '#1f6f78', '#c0392b']} earrings apron={F.green} top="#f3efe7" prop={prop} phase={phase} smile={smile} />
)

/** Tatenda: business development officer at the incubator. */
export const Tatenda: React.FC<{ prop?: Prop; smile?: number }> = ({ prop = 'none', smile = 0.4 }) => (
  <Person hair="short" top="#2d5b8a" lanyard prop={prop} skin="#4e2f20" smile={smile} phase={37} />
)
