import { Fragment } from 'react'
import { useCurrentFrame, useVideoConfig } from 'remotion'
import { fontFamily, LEAD_IN_FRAMES } from '../theme'
import { arrive, BrickRail, BrickTexture, F, rise, Stage, Words } from './look'
import { Person, Rutendo, Tatenda } from './People'
import type { Chat, Stage as JourneyStage } from './script'

// WhatsApp, as people use it. Every message below is worded as the platform sends it (functions/src/whatsappBot.ts,
// deadlineDigest.ts, followUps.ts, riskChases.ts and ai-backend/whatsapp_agent.py); the names are the demo hub's.
// What the bot cannot do (photos, voice notes, other languages, invites to SMEs) is never shown.

type Bot = { kind: 'bot'; at: number; text: string; header?: string; footer?: string; buttons?: string[]; list?: string; time?: string }
type Me = { kind: 'me'; at: number; text: string; typed?: boolean }
type Tap = { kind: 'tap'; at: number; message: number; button: number }
type Sheet = { kind: 'sheet'; at: number; until: number; title: string; sections: { title: string; rows: [string, string][] }[]; pick: string }
type Banner = { kind: 'banner'; at: number; until: number; title: string; text: string }
type Step = Bot | Me | Tap | Sheet | Banner

const APP = 'https://smart-incubation-71f96.web.app'
const CASH = 'Cash Flow & Budgeting Workshop'
const SME_MENU: Sheet['sections'] = [
  { title: 'My programme', rows: [['📋 Diagnostic plan', 'Your growth plan and what is required'], ['🛠 My interventions', 'Status, progress and who is delivering']] },
  { title: 'Appointments', rows: [['📅 Next appointments', 'What is coming up'], ['🕘 Past appointments', 'Sessions already held']] },
  { title: 'Something else?', rows: [['💬 Ask me anything', 'Type it in your own words'], ['❓ What can you do?', 'A quick guide']] },
]

/** Each chat as steps at shares (0–1) of the scene, so a longer cut simply plays the same chat more slowly. */
/** Each chat as steps at shares (0–1) of the scene. `title`/`avatar` set the chat header (Smart Incubation by default). */
const CHATS: Record<Chat, { contact: Who; clock: string; steps: Step[]; side?: 'chase'; title?: string; avatar?: 'qx' }> = {
  // Smart Qx: the Qx-Core books on WhatsApp, for the smallest businesses. Its onboarding is worded as the bot words it
  // (currency, then "Step 1 of 5: what you sell", then "Step 2 of 5: your first sale"); Ronald's own replies and the
  // bot's answers to them are a simulation in the same words and style. The number is never shown.
  smartqx: {
    contact: 'ronald',
    clock: '07:42',
    title: 'SmartQx',
    avatar: 'qx',
    steps: [
      { kind: 'bot', at: 0.03, text: 'First, which currency do you use? Tap one, or type yours, like BWP or KES.', buttons: ['US Dollar ($)', 'ZiG (ZWG)', 'Rand (R)'] },
      { kind: 'tap', at: 0.38, message: 0, button: 0 },
      { kind: 'me', at: 0.4, text: 'US Dollar ($)' },
      { kind: 'bot', at: 0.44, text: 'Got it. I’ll use US Dollars.' },
      { kind: 'bot', at: 0.48, text: '*Step 1 of 5: what you sell*\n\nSelling goods? Tell me what you bought to sell, like I bought 100 tomatoes for $200.\nSelling a service? Tell me what you do, like I do plumbing or I braid hair.' },
      { kind: 'me', at: 0.6, text: 'I install solar systems', typed: true },
      { kind: 'bot', at: 0.64, text: '✅ Got it — I’ll treat *Solar installation* as a service (no stock needed). What do you usually charge? Reply: [amount] — or just record the sale when it happens.' },
      { kind: 'me', at: 0.72, text: '$450 for a home system', typed: true },
      { kind: 'bot', at: 0.75, text: '✅ Solar installation: $450 for a home system.\n\n*Step 2 of 5: your first sale*\n\nTell me a sale the way you’d tell a friend. I show you every record before I save it.' },
      { kind: 'me', at: 0.85, text: 'I installed a system for Mr Ncube for $450', typed: true },
      { kind: 'bot', at: 0.88, text: '🧾 *Check this sale*\nMr Ncube · Solar installation · $450.00\n\nHas Mr Ncube paid yet?', buttons: ['✅ Paid', '⏳ Not yet'] },
      { kind: 'tap', at: 0.94, message: 10, button: 1 },
      { kind: 'me', at: 0.95, text: '⏳ Not yet' },
      { kind: 'bot', at: 0.98, text: '✅ Saved. Mr Ncube owes you *$450*.' },
    ],
  },
  sme: {
    contact: 'rutendo',
    clock: '10:24',
    steps: [
      { kind: 'me', at: 0.07, text: 'hi', typed: true },
      { kind: 'bot', at: 0.12, header: 'Smart Incubation', text: 'Hey there Rutendo 👋\nWhat can I help you with today?', footer: 'Send “menu” any time to come back here', list: 'See options' },
      { kind: 'tap', at: 0.22, message: 1, button: 0 },
      { kind: 'sheet', at: 0.24, until: 0.37, title: 'See options', sections: SME_MENU, pick: '🛠 My interventions' },
      { kind: 'me', at: 0.38, text: '🛠 My interventions' },
      {
        kind: 'bot', at: 0.43,
        text: `🛠 *Interventions*: 3 total, 3 active\n\n1. ${CASH} — Farai Ncube (in progress, 60%)\n2. Marketing Strategy Development — Nyasha Chikwanha (in progress, 35%)\n3. Food Safety & Hygiene Audit — Farai Ncube (assigned, 0%)`,
        buttons: ['📅 Next appointments', '🏠 Main menu'],
      },
      { kind: 'me', at: 0.7, text: 'What have I got coming up?', typed: true },
      // Free text goes to the assistant, which can read her upcoming appointments and answers in its own words.
      { kind: 'bot', at: 0.79, text: `Your next session is the ${CASH} with Farai Ncube, on Friday at 10:00. 📅` },
    ],
  },
  digest: {
    contact: 'tatenda',
    clock: '07:00',
    steps: [
      { kind: 'banner', at: 0.04, until: 0.2, title: 'Smart Incubation', text: '🔔 Hi Tatenda 👋 You have 3 interventions needing attention' },
      {
        kind: 'bot', at: 0.2, time: '07:00',
        text: `🔔 *Smart Incubation*\n\nHi Tatenda 👋 You have *3 interventions needing attention*:\n\n⚠️ ${CASH} · Sakubva Stitches · 4 days overdue\n🗓️ Food Safety & Hygiene Audit · Nzungu Foods · due in 2 days\n🗓️ Marketing Strategy Development · Chinhoyi Layers · due today\n\nReview them here: ${APP}/operations/interventions/monitoring`,
      },
    ],
  },
  booking: {
    contact: 'tatenda',
    clock: '14:10',
    steps: [
      { kind: 'me', at: 0.16, text: 'Book a session with Nzungu Foods on Thursday at 10', typed: true },
      {
        kind: 'bot', at: 0.26,
        text: `*Schedule appointment*\n\nSME: Nzungu Foods\nIntervention: ${CASH}\nWhen: Thu 14 Jan 2027, 10:00 – 11:00 (Africa/Harare)\nFormat: Online\n\n• The SME must accept the appointment before it is confirmed.`,
        buttons: ['Confirm', 'Discard'],
      },
      { kind: 'tap', at: 0.52, message: 1, button: 0 },
      { kind: 'me', at: 0.54, text: 'Confirm' },
      { kind: 'bot', at: 0.59, text: 'Authorisation required. Reply with your bot action PIN to confirm. Send “menu” to cancel. This PIN is separate from your Smart Incubation password.' },
      { kind: 'me', at: 0.75, text: '••••', typed: true },
      { kind: 'bot', at: 0.81, text: 'Done — schedule appointment completed.' },
    ],
  },
  chase: {
    contact: 'rutendo',
    clock: '09:12',
    side: 'chase',
    steps: [
      { kind: 'banner', at: 0.06, until: 0.24, title: 'Smart Incubation', text: 'Hi Rutendo. Please send your monthly figures (revenue and jobs).' },
      { kind: 'bot', at: 0.24, time: '09:12', text: `Hi Rutendo. Please send your monthly figures (revenue and jobs). ${APP}/incubatee/metrics` },
    ],
  },
  checkback: {
    contact: 'rutendo',
    clock: '11:05',
    steps: [
      {
        kind: 'bot', at: 0.04,
        text: `🔁 *${CASH}*\n\nIt set out to: A monthly budget in use, with cash flow tracked every week\n\nFrom what you see in your business, has this change happened?`,
        buttons: ['✅ Yes', '🟡 Partly', '❌ No'],
      },
      { kind: 'tap', at: 0.3, message: 0, button: 0 },
      { kind: 'me', at: 0.32, text: '✅ Yes' },
      { kind: 'bot', at: 0.38, text: `Thank you. Recorded *Yes* for ${CASH}.\n\nIf you like, reply with a short note on what you have seen, or send “skip”.` },
      { kind: 'me', at: 0.66, text: 'I now budget every month and I know my margin on every jar', typed: true },
      { kind: 'bot', at: 0.74, text: 'Thank you, your note is saved.', buttons: ['🛠 My interventions', '🏠 Main menu'] },
    ],
  },
  followup: {
    contact: 'farai',
    clock: '08:30',
    steps: [
      { kind: 'bot', at: -1, time: '08:00', text: `🔔 *Smart Incubation*\n\nHi Farai 👋 You have *1 follow-up check due*:\n\n🗓️ ${CASH} · Nzungu Foods · due today\n\nReply “follow-ups” to record what you have observed.` },
      { kind: 'me', at: 0.1, text: 'follow-ups', typed: true },
      { kind: 'bot', at: 0.15, text: '🔁 *Follow-ups due*: 1\n\nPick one to record what you have observed.', list: 'Choose follow-up' },
      { kind: 'tap', at: 0.21, message: 2, button: 0 },
      { kind: 'sheet', at: 0.22, until: 0.3, title: 'Choose follow-up', sections: [{ title: 'Available options', rows: [[CASH, 'Nzungu Foods · due 2027/01/14']] }], pick: CASH },
      {
        kind: 'bot', at: 0.33,
        text: `🔁 *${CASH}* — Nzungu Foods\n\nIntended change: A monthly budget in use, with cash flow tracked every week\n\nThe SME said: *Yes* — “I now budget every month and I know my margin on every jar”\n\nBased on what you have seen, has this change happened?`,
        buttons: ['✅ Achieved', '🟡 Partially', '⏳ Not yet'],
      },
      { kind: 'tap', at: 0.5, message: 4, button: 0 },
      { kind: 'me', at: 0.52, text: '✅ Achieved' },
      { kind: 'bot', at: 0.57, text: 'Add a short note on what you observed (for example “forecast updated monthly”), or send “skip”.' },
      { kind: 'me', at: 0.74, text: 'Budget in use; cash flow reviewed weekly', typed: true },
      { kind: 'bot', at: 0.8, text: `Recorded: *Achieved* for ${CASH} (Nzungu Foods). This follow-up is now closed.`, buttons: ['🔁 Follow-ups due', '🏠 Main menu'] },
    ],
  },
}

type Who = 'rutendo' | 'tatenda' | 'farai' | 'ronald'
const FACES: Record<Who, React.ReactNode> = {
  rutendo: <Rutendo prop="none" smile={0.8} />,
  tatenda: <Tatenda smile={0.7} />,
  farai: <Person hair="short" glasses beard top="#3d4a3a" skin="#4a2c1d" smile={0.6} phase={63} />,
  ronald: <Person hair="short" beard top="#22314f" skin="#3d2418" smile={0.7} phase={21} />,
}

// ---- WhatsApp pieces ------------------------------------------------------------------------------------------------

const WA = { header: '#008069', wall: '#efeae2', out: '#d9fdd3', link: '#027eb5', tick: '#53bdeb', text: '#111b21', meta: '#667781' }
const PHONE_W = 500
const PHONE_H = 1000

/** WhatsApp's own formatting: *bold*, and links in blue. */
const Formatted: React.FC<{ text: string }> = ({ text }) => (
  <>
    {text.split('\n').map((line, index) => (
      <Fragment key={index}>
        {index > 0 && <br />}
        {line.split(/(\*[^*]+\*|https?:\/\/\S+)/g).map((part, i) =>
          part.startsWith('*') && part.endsWith('*') && part.length > 2 ? <b key={i}>{part.slice(1, -1)}</b>
            : part.startsWith('http') ? <span key={i} style={{ color: WA.link, wordBreak: 'break-all' }}>{part}</span>
              : <Fragment key={i}>{part}</Fragment>,
        )}
      </Fragment>
    ))}
  </>
)

/** Grows from nothing to its full height, so the chat scrolls up smoothly as each message lands. */
const Grow: React.FC<{ t: number; children: React.ReactNode }> = ({ t, children }) => (
  <div style={{ display: 'grid', gridTemplateRows: `${t}fr`, opacity: t }}>
    <div style={{ overflow: 'hidden', minHeight: 0 }}>{children}</div>
  </div>
)

const Ticks: React.FC<{ read: boolean }> = ({ read }) => (
  <svg width={18} height={12} viewBox="0 0 18 12" fill="none" stroke={read ? WA.tick : WA.meta} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 6.5l3 3L10 2.5" /><path d="M7 9.5l1 0.5L17 2.5" />
  </svg>
)

const BotBubble: React.FC<{ step: Bot; tapped: number | null; clock: string }> = ({ step, tapped, clock }) => {
  const press = (index: number) => (tapped === index ? 'rgba(0,128,105,0.14)' : '#fff')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '5px 0' }}>
      <div style={{ maxWidth: 380, background: '#fff', borderRadius: '0 12px 12px 12px', boxShadow: '0 1px 1px rgba(11,20,26,0.13)', overflow: 'hidden' }}>
        <div style={{ padding: '9px 12px 6px', fontSize: 18.5, lineHeight: 1.38, color: WA.text }}>
          {step.header && <div style={{ fontWeight: 700, fontSize: 19.5, marginBottom: 4 }}>{step.header}</div>}
          <Formatted text={step.text} />
          {step.footer && <div style={{ marginTop: 6, fontSize: 15.5, color: WA.meta }}>{step.footer}</div>}
          <div style={{ textAlign: 'right', fontSize: 13.5, color: WA.meta, marginTop: 2 }}>{step.time ?? clock}</div>
        </div>
        {step.list && (
          <div style={{ borderTop: '1px solid #e9edef', padding: '11px 0', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, color: WA.link, fontSize: 18, fontWeight: 600, background: press(0) }}>
            <svg width={18} height={18} viewBox="0 0 24 24" fill={WA.link}><path d="M3 5h2v2H3zm4 0h14v2H7zM3 11h2v2H3zm4 0h14v2H7zm-4 6h2v2H3zm4 0h14v2H7z" /></svg>
            {step.list}
          </div>
        )}
      </div>
      {step.buttons && (
        <div style={{ width: 380, display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
          {step.buttons.map((button, index) => (
            <div key={button} style={{ padding: '11px 0', borderRadius: 10, background: press(index), boxShadow: '0 1px 1px rgba(11,20,26,0.13)', textAlign: 'center', color: WA.link, fontSize: 18, fontWeight: 600 }}>
              {button}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const MeBubble: React.FC<{ text: string; clock: string; read: boolean }> = ({ text, clock, read }) => (
  <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '5px 0' }}>
    <div style={{ maxWidth: 360, background: WA.out, borderRadius: '12px 0 12px 12px', padding: '8px 12px 6px', boxShadow: '0 1px 1px rgba(11,20,26,0.13)', fontSize: 18.5, lineHeight: 1.38, color: WA.text }}>
      {text}
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 10, fontSize: 13.5, color: WA.meta, translate: '0 4px' }}>
        {clock} <Ticks read={read} />
      </span>
    </div>
  </div>
)

/** Qx's mark: a ring running purple to magenta, with a dot where it closes. */
const QxAvatar: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ flex: 'none', width: size, height: size, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 40 40">
      <defs><linearGradient id="qx-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4c1d95" /><stop offset="1" stopColor="#db2777" /></linearGradient></defs>
      <circle cx="20" cy="20" r="14" fill="none" stroke="url(#qx-ring)" strokeWidth="6" strokeDasharray="76 12" transform="rotate(40 20 20)" />
      <circle cx="31" cy="31" r="4" fill="#ef4444" />
    </svg>
  </div>
)

const Avatar: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ flex: 'none', width: size, height: size, borderRadius: '50%', background: `linear-gradient(145deg, #a78bfa, ${F.purple} 55%, #6d28d9)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" />
    </svg>
  </div>
)

/** The phone: Smart Incubation's chat, the steps played in order. */
export const Phone: React.FC<{ chat: Chat; speechFrames: number }> = ({ chat, speechFrames }) => {
  const frame = useCurrentFrame()
  const span = useSpan(speechFrames)
  const { steps, clock } = CHATS[chat]
  const f = (share: number) => (share < 0 ? -100 : Math.round(span * share))

  // What is being typed right now: the next typed message, letter by letter, in the frames before it is sent.
  const typing = steps.find((step): step is Me => step.kind === 'me' && Boolean(step.typed) && frame < f(step.at) && frame >= f(step.at) - typeFrames(step.text) - 4)
  const typedText = typing ? typing.text.slice(0, Math.max(0, Math.floor(((frame - (f(typing.at) - typeFrames(typing.text) - 4)) / typeFrames(typing.text)) * typing.text.length))) : ''

  const sheet = steps.find((step): step is Sheet => step.kind === 'sheet' && frame >= f(step.at) - 2 && frame < f(step.until) + 10)
  const banner = steps.find((step): step is Banner => step.kind === 'banner' && frame >= f(step.at) && frame < f(step.until) + 10)

  return (
    <div style={{ width: PHONE_W, height: PHONE_H, borderRadius: 64, background: '#15161a', padding: 14, boxShadow: '0 60px 120px -40px rgba(21,18,31,0.6), inset 0 0 0 2px #2c2e35', ...rise(frame, 0, 60) }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 52, overflow: 'hidden', background: WA.wall, fontFamily }}>
        {/* Status bar and chat header. */}
        <div style={{ position: 'relative', zIndex: 2, background: WA.header, color: '#fff' }}>
          <div style={{ height: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 34px 0', fontSize: 16, fontWeight: 600 }}>
            <span>{clock}</span>
            <span style={{ width: 110, height: 30, borderRadius: 16, background: '#0b0b0d', translate: '0 -2px' }} />
            <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <svg width={18} height={12} viewBox="0 0 18 12" fill="#fff"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2" width="3" height="10" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" opacity="0.5" /></svg>
              <svg width={26} height={12} viewBox="0 0 26 12"><rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="#fff" /><rect x="2" y="2" width="15" height="8" rx="2" fill="#fff" /><rect x="23.5" y="4" width="2" height="4" rx="1" fill="#fff" /></svg>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 16px 12px' }}>
            <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg>
            {CHATS[chat].avatar === 'qx' ? <QxAvatar size={44} /> : <Avatar size={44} />}
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{CHATS[chat].title ?? 'Smart Incubation'}</div>
              <div style={{ fontSize: 14.5, opacity: 0.85 }}>online</div>
            </div>
          </div>
        </div>
        {/* The conversation, anchored to the bottom so it scrolls up as messages arrive. */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 108, bottom: 74, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '0 14px', overflow: 'hidden' }}>
          <div style={{ alignSelf: 'center', margin: '10px 0', padding: '5px 12px', borderRadius: 8, background: '#ffffffcc', fontSize: 14, color: WA.meta }}>TODAY</div>
          {steps.map((step, index) => {
            if (step.kind !== 'bot' && step.kind !== 'me') return null
            const t = step.at < 0 ? 1 : arrive(frame, f(step.at), 10)
            if (t <= 0) return null
            if (step.kind === 'me') return <Grow key={index} t={t}><MeBubble text={step.text} clock={clock} read={frame > f(step.at) + 12} /></Grow>
            const tap = steps.find((s): s is Tap => s.kind === 'tap' && s.message === index && frame >= f(s.at))
            return <Grow key={index} t={t}><BotBubble step={step} tapped={tap ? tap.button : null} clock={clock} /></Grow>
          })}
        </div>
        {/* The message box: what is being typed, and the send button. */}
        <div style={{ position: 'absolute', left: 10, right: 10, bottom: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ flex: 1, minHeight: 50, borderRadius: 26, background: '#fff', display: 'flex', alignItems: 'center', padding: '8px 18px', fontSize: 18.5, color: typedText ? WA.text : WA.meta, boxShadow: '0 1px 1px rgba(11,20,26,0.1)' }}>
            {typedText || 'Message'}
            {typedText && <span style={{ width: 2, height: 22, marginLeft: 1, background: WA.header, opacity: frame % 16 < 8 ? 1 : 0 }} />}
          </div>
          <div style={{ flex: 'none', width: 50, height: 50, borderRadius: '50%', background: WA.header, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {typedText
              ? <svg width={22} height={22} viewBox="0 0 24 24" fill="#fff"><path d="M3 20.5l18-8.5L3 3.5v6.6l12 1.9-12 1.9z" /></svg>
              : <svg width={22} height={22} viewBox="0 0 24 24" fill="#fff"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12z" /></svg>}
          </div>
        </div>
        {/* The options list, as a bottom sheet. */}
        {sheet && <OptionSheet sheet={sheet} open={arrive(frame, f(sheet.at), 10) - arrive(frame, f(sheet.until), 10)} picked={frame >= f(sheet.until) - Math.round(span * 0.03)} />}
        {/* A notification sliding down from the top. */}
        {banner && (
          <div style={{ position: 'absolute', left: 12, right: 12, top: 12, padding: '14px 16px', borderRadius: 22, background: 'rgba(250,250,252,0.97)', boxShadow: '0 20px 40px -20px rgba(0,0,0,0.5)', display: 'flex', gap: 12, translate: `0 ${(arrive(frame, f(banner.at), 12) - arrive(frame, f(banner.until), 10) - 1) * 140}px` }}>
            <div style={{ flex: 'none', width: 40, height: 40, borderRadius: 10, background: '#25d366', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={24} height={24} viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" /></svg>
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700, color: WA.text }}><span>{banner.title}</span><span style={{ fontWeight: 400, color: WA.meta }}>now</span></div>
              <div style={{ fontSize: 15.5, color: WA.text, marginTop: 2, lineHeight: 1.3 }}>{banner.text}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** The chat plays over the narration and a little of the air after it, so the phone keeps pace with the voice. */
const useSpan = (speechFrames: number) => {
  const { durationInFrames } = useVideoConfig()
  const after = Math.max(0, durationInFrames - LEAD_IN_FRAMES - speechFrames)
  return Math.min(durationInFrames, LEAD_IN_FRAMES + speechFrames + Math.round(after * 0.4))
}

const typeFrames = (text: string) => Math.min(42, Math.max(10, Math.round(text.length * 1.1)))

const OptionSheet: React.FC<{ sheet: Sheet; open: number; picked: boolean }> = ({ sheet, open, picked }) => (
  <>
    <div style={{ position: 'absolute', inset: 0, background: `rgba(11,20,26,${0.4 * open})` }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, translate: `0 ${(1 - open) * 105}%`, background: '#fff', borderRadius: '24px 24px 0 0', padding: '12px 0 24px' }}>
      <div style={{ width: 40, height: 5, borderRadius: 3, background: '#d1d7db', margin: '0 auto 10px' }} />
      <div style={{ textAlign: 'center', fontSize: 19, fontWeight: 700, color: WA.text, paddingBottom: 10 }}>{sheet.title}</div>
      {sheet.sections.map((section) => (
        <div key={section.title}>
          <div style={{ padding: '10px 22px 4px', fontSize: 15, fontWeight: 600, color: WA.header }}>{section.title}</div>
          {section.rows.map(([title, description]) => {
            const chosen = picked && title === sheet.pick
            return (
              <div key={title} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 22px', background: chosen ? 'rgba(0,128,105,0.08)' : 'transparent' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 18, color: WA.text }}>{title}</div>
                  <div style={{ fontSize: 14.5, color: WA.meta, marginTop: 2 }}>{description}</div>
                </div>
                <div style={{ width: 22, height: 22, borderRadius: '50%', border: `2px solid ${chosen ? WA.header : '#aebac1'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {chosen && <div style={{ width: 12, height: 12, borderRadius: '50%', background: WA.header }} />}
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  </>
)

/** The risk register's side of a chase: sent from the app, and the team can see it has been read. */
const ChaseCard: React.FC<{ speechFrames: number }> = ({ speechFrames }) => {
  const frame = useCurrentFrame()
  const span = useSpan(speechFrames)
  const sent = Math.round(span * 0.2)
  const read = Math.round(span * 0.55)
  return (
    <div style={{ width: 460, padding: '24px 26px', borderRadius: 22, background: '#fff', boxShadow: '0 40px 80px -40px rgba(21,18,31,0.45)', fontFamily, ...rise(frame, 6, 30) }}>
      <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 3, color: F.purple }}>RISK REGISTER</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: F.ink, marginTop: 6 }}>Nzungu Foods</div>
      <div style={{ fontSize: 19, color: F.muted, marginTop: 2 }}>Monthly figures missing</div>
      <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[['Reminder sent on WhatsApp', sent, F.green], ['Read', read, '#2563eb']].map(([label, start, color]) => (
          <div key={label as string} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 21, fontWeight: 600, color: F.ink, ...rise(frame, start as number, 14) }}>
            <span style={{ width: 30, height: 30, borderRadius: 9, background: `${color}1f`, color: color as string, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>✓</span>
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}

/** A face in a circle, cropped from the waist-up figure. */
const Face: React.FC<{ who: Who; size: number }> = ({ who, size }) => {
  const scale = size / 160
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', background: F.cream, boxShadow: `0 0 0 6px #fff, 0 20px 40px -20px rgba(0,0,0,0.4)`, position: 'relative' }}>
      <div style={{ position: 'absolute', left: -44 * scale, top: -30 * scale, width: 248 * scale, height: 322 * scale }}>{FACES[who]}</div>
    </div>
  )
}

/** One WhatsApp exchange: who is chatting and what it gives them on the left, the phone on the right. */
export const WhatsAppScene: React.FC<{ chat: Chat; stage: JourneyStage; who: string; points: string[]; speechFrames: number }> = ({ chat, stage, who, points, speechFrames }) => {
  const frame = useCurrentFrame()
  const span = useSpan(speechFrames)
  const [name, role] = who.split(' · ')
  const contact = CHATS[chat].contact
  return (
    <Stage background={F.clay} vignette={0.12}>
      <BrickTexture opacity={0.07} />
      <div style={{ position: 'absolute', left: 130, top: 0, bottom: 150, width: 760, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 26, ...rise(frame, 4, 24) }}>
          <Face who={contact} size={150} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 22, fontWeight: 700, letterSpacing: 4, color: '#128c4b' }}>
              <svg width={26} height={26} viewBox="0 0 24 24" fill="#25d366"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" /></svg>
              ON WHATSAPP
            </div>
            <div style={{ fontSize: 50, fontWeight: 800, letterSpacing: -1.4, color: F.ink, marginTop: 4 }}>{name}</div>
            {role && <div style={{ fontSize: 26, fontWeight: 600, color: F.muted }}>{role}</div>}
          </div>
        </div>
        <div style={{ marginTop: 50, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {points.map((point, index) => (
            <div key={point} style={{ display: 'flex', alignItems: 'center', gap: 18, ...rise(frame, Math.round(span * (0.08 + index * 0.22)), 20) }}>
              <span style={{ flex: 'none', width: 42, height: 42, borderRadius: 12, background: 'rgba(31,122,77,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={F.green} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              <Words text={point} start={Math.round(span * (0.08 + index * 0.22))} gap={2} style={{ fontSize: 36, fontWeight: 700, color: F.ink, lineHeight: 1.2 }} />
            </div>
          ))}
        </div>
        {CHATS[chat].side === 'chase' && <div style={{ marginTop: 44 }}><ChaseCard speechFrames={speechFrames} /></div>}
      </div>
      <div style={{ position: 'absolute', right: 170, top: 40 }}><Phone chat={chat} speechFrames={speechFrames} /></div>
      <div style={{ position: 'absolute', left: 130, bottom: 64 }}><BrickRail stage={stage} /></div>
    </Stage>
  )
}
