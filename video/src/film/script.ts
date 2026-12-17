// "Foundations": the four-minute film for Zimbabwe, told the way the Qx Super Agent film is told: photoreal story
// scenes with a place-and-time chip, the real products on a cream page with the one thing that matters boxed and
// labelled, a short headline beside them, and subtitles burned in throughout.
// Rutendo (Nzungu Foods, peanut butter, Masasa) and Ronald (solar installs, Gweru) are fictional. The story stills are
// made with Gemini (photoreal.mjs → public/photoreal); the screens are recordings of the real products (record.mjs):
// Qx-Core (relabelled for Rutendo: name, business and US dollars), Smart Qx on WhatsApp (Ronald's chat, worded as the
// bot words things), and Smart Incubation (the Zimbabwean demo incubator).
// Narration: node generate-voiceover.ts --film → public/voiceover/film/<id>.mp3.
// Facts: FinScope MSME Survey Zimbabwe 2022 (FinMark Trust).

/** A box drawn round one thing on a screen recording, with its label. Positions are shares of the recording (0–1);
 *  `from`/`to` are shares of the scene. */
export type Callout = { x: number; y: number; w: number; h: number; label: string; from: number; to: number }
export type Clip = { src: string; from: number; to: number; zoom?: { x: number; y: number; scale: number }; callouts?: Callout[] }

/** Words wrapped in *stars* are highlighted. */
export type Headline = { title: string; sub?: string }

export type Shot = { image: string; push?: 'in' | 'out' | 'left' | 'right' }

export type Scene = {
  id: string
  /** The small tag at the top left: which product, or the film's name. */
  tag: string
  narration: string
  /** What the voice reads, when it must differ from the subtitle (a place name spelled for its pronunciation). */
  say?: string
} & (
  | { kind: 'story'; shots: Shot[]; chip?: string; name?: string }
  | { kind: 'stat'; figures: { value: string; label: string }[]; source: string }
  | { kind: 'title'; title: string; line: string }
  | { kind: 'screen'; headline: Headline; clips: Clip[]; lead?: Shot }
  | { kind: 'phone'; headline: Headline; chat: 'smartqx' | 'sme' }
  | { kind: 'close'; shots: Shot[] }
)

const FILM = 'Smart Incubation'

export const SCENES: Scene[] = [
  // ---- The ambition -------------------------------------------------------------------------------------------
  {
    id: 'foundation', tag: FILM, kind: 'story', chip: 'Harare', shots: [{ image: 's-foundation', push: 'in' }],
    narration: 'In Zimbabwe, we build one brick at a time, as the money comes in. And always, foundation first.',
  },
  {
    id: 'rutendo', tag: FILM, kind: 'story', chip: 'Masasa, Harare', name: 'Rutendo · Nzungu Foods', shots: [{ image: 's-rutendo-work', push: 'in' }],
    narration: 'Rutendo makes peanut butter in Masasa. Orders arrive faster than she can fill them, and she has a plan: a second roaster, two more staff, and a place on supermarket shelves.',
    // Masasa is said "Marsasa" (Maa-sasa), not "Mee-sasa".
    say: 'Rutendo makes peanut butter in Marsasa. Orders arrive faster than she can fill them, and she has a plan: a second roaster, two more staff, and a place on supermarket shelves.',
  },
  {
    id: 'ronald', tag: FILM, kind: 'story', chip: 'Gweru', name: 'Ronald · solar installer', shots: [{ image: 's-ronald-roof', push: 'left' }],
    narration: 'Ronald installs solar systems in Gweru. Every week, another family wants power that stays on.',
  },
  // ---- Problem one: the books ---------------------------------------------------------------------------------
  {
    id: 'books', tag: FILM, kind: 'story', chip: '11:40 pm, again', shots: [{ image: 's-rutendo-night', push: 'in' }, { image: 's-ronald-papers', push: 'right' }],
    narration: 'But behind the work, the business lives in an exercise book, a tin of receipts and a hundred WhatsApp chats. What did she really make last month? Who still owes him? They work harder every month, and still cannot see their business clearly.',
  },
  {
    id: 'records', tag: FILM, kind: 'stat', source: 'FinScope MSME Survey Zimbabwe 2022, FinMark Trust',
    figures: [{ value: '8%', label: 'have a written business plan' }, { value: '21%', label: 'keep up-to-date financial records' }],
    narration: 'They are not alone. Only eight percent of Zimbabwe’s small businesses have a written plan, and about one in five keeps up-to-date records.',
  },
  // ---- Answer one: Qx-Core and Smart Qx -----------------------------------------------------------------------
  {
    id: 'qx-pos', tag: 'Qx-Core', kind: 'screen', lead: { image: 's-rutendo-counter', push: 'in' },
    headline: { title: 'Sold. *Recorded.*', sub: 'Every jar at the counter goes straight into her books' },
    clips: [{ src: 'q-pos', from: 1.0, to: 13.5, zoom: { x: 0.66, y: 0.62, scale: 1.3 }, callouts: [{ x: 0.654, y: 0.775, w: 0.192, h: 0.112, label: 'Sold, and in the books', from: 0.78, to: 1 }] }],
    narration: 'So Rutendo starts with her books. In Qx-Core, every jar she sells at the counter is recorded as it happens.',
  },
  {
    id: 'qx-chat', tag: 'Qx-Core', kind: 'screen',
    headline: { title: 'Say it in *plain words*', sub: 'Nothing is saved until she confirms' },
    clips: [
      { src: 'q-chat', from: 1.5, to: 6.5, zoom: { x: 0.5, y: 0.66, scale: 1.4 } },
      { src: 'q-chat', from: 14, to: 21.5, zoom: { x: 0.52, y: 0.5, scale: 1.3 }, callouts: [{ x: 0.358, y: 0.746, w: 0.323, h: 0.033, label: 'Saved only when she confirms', from: 0.12, to: 0.46 }] },
      { src: 'q-chat', from: 31.5, to: 38.5, zoom: { x: 0.52, y: 0.6, scale: 1.3 }, callouts: [{ x: 0.348, y: 0.752, w: 0.342, h: 0.04, label: 'Her profit this month', from: 0.35, to: 1 }] },
    ],
    narration: 'Away from the counter, she just tells it. Qx-Core prepares the record, and saves it only when she confirms. She asks for this month’s income statement, and it is there.',
  },
  {
    id: 'qx-twin', tag: 'Qx-Core', kind: 'screen',
    headline: { title: 'A thousand *futures*', sub: 'Qx Twin plays her business forward' },
    clips: [{ src: 'q-twin', from: 0.5, to: 19, callouts: [{ x: 0.221, y: 0.37, w: 0.085, h: 0.47, label: 'Kitchen fire: sales down 30%', from: 0.74, to: 0.88 }, { x: 0.2, y: 0.255, w: 0.145, h: 0.1, label: 'Her cash still holds', from: 0.86, to: 1 }] }],
    narration: 'Then the twin plays her business forward a thousand times. What if the kitchen catches fire? Sales drop for weeks, and she can see her cash still holds.',
  },
  {
    id: 'smartqx', tag: 'Smart Qx', kind: 'phone', chat: 'smartqx',
    headline: { title: 'The same books, on *WhatsApp*', sub: 'Smart Qx, for the smallest businesses' },
    narration: 'Ronald is always on the road, so he uses Smart Qx: the same books, on WhatsApp. He picks his currency, says what he does, and records a job the way he would tell a friend.',
  },
  // ---- Problem two: growing -----------------------------------------------------------------------------------
  {
    id: 'growth', tag: FILM, kind: 'story', chip: 'The buyer', shots: [{ image: 's-buyer', push: 'in' }],
    narration: 'Now the books are clean. But the buyer wants proof she can supply at scale, and growing takes more than records: money for a roaster, an expert’s help, and a plan.',
  },
  // ---- Answer two: Smart Incubation ---------------------------------------------------------------------------
  {
    id: 'reveal', tag: FILM, kind: 'title', title: 'Smart *Incubation*', line: 'From application to results',
    narration: 'This is Smart Incubation: one platform that takes every business from application to results.',
  },
  {
    id: 'assess', tag: FILM, kind: 'screen',
    headline: { title: 'Every gap, *mapped*', sub: 'Apply online, then an assessment area by area' },
    clips: [{ src: 'f-apply', from: 3.2, to: 12 }, { src: 'f-assess', from: 1.0, to: 13.5 }],
    narration: 'Rutendo applies online, and the incubator assesses her business area by area, so every gap is clear.',
  },
  {
    id: 'plan', tag: FILM, kind: 'screen',
    headline: { title: 'One plan, *both signed*', sub: 'Each gap becomes a piece of support' },
    clips: [{ src: 'f-plan', from: 0.5, to: 10.0 }],
    narration: 'Each gap becomes part of a growth plan that she and the incubator both sign.',
  },
  {
    id: 'agentic', tag: FILM, kind: 'screen',
    headline: { title: 'Ask in *plain words*', sub: 'The agent prepares it; he confirms' },
    clips: [
      { src: 'f-agentic', from: 4.5, to: 10.5, zoom: { x: 0.5, y: 0.85, scale: 1.6 } },
      { src: 'f-agentic', from: 20, to: 32, zoom: { x: 0.5, y: 0.2, scale: 1.7 }, callouts: [{ x: 0.327, y: 0.37, w: 0.041, h: 0.03, label: 'Nothing changes until he confirms', from: 0.15, to: 0.6 }] },
    ],
    narration: 'Tatenda runs the programme just by asking. The agent prepares the assignment, and nothing changes until he confirms.',
  },
  {
    id: 'consultant', tag: FILM, kind: 'screen',
    headline: { title: 'Proof, *not promises*', sub: 'Every session logged, with evidence' },
    clips: [{ src: 'f-consultant', from: 0.5, to: 8 }, { src: 'f-evidence', from: 4, to: 15.8 }],
    narration: 'Farai, her consultant, logs every session with proof of the work.',
  },
  {
    id: 'whatsapp', tag: FILM, kind: 'phone', chat: 'sme',
    headline: { title: 'Her progress, on *WhatsApp*', sub: 'Her support, her progress, her next session' },
    narration: 'And Rutendo follows it all on WhatsApp: her support, her progress, her next session.',
  },
  {
    id: 'twin', tag: FILM, kind: 'screen',
    headline: { title: 'The fastest way to *funding*', sub: 'Her digital twin, six months back and six ahead' },
    clips: [{ src: 'f-twin', from: 8.0, to: 29.0 }],
    narration: 'Her digital twin shows when she will be ready for funding, and switches on the moves that get her there faster.',
  },
  {
    id: 'impact', tag: FILM, kind: 'screen',
    headline: { title: 'Results, *as they happen*', sub: 'For the incubator, and for the funders behind it' },
    clips: [{ src: 'f-report', from: 0.5, to: 12 }, { src: 'f-funder', from: 0.5, to: 9 }],
    narration: 'When a funder asks what changed, the answer is ready: support delivered, revenue before and after, and jobs created.',
  },
  // ---- The change ---------------------------------------------------------------------------------------------
  {
    id: 'after', tag: FILM, kind: 'story', chip: 'Nine months later', shots: [{ image: 's-after-rutendo', push: 'in' }, { image: 's-after-ronald', push: 'left' }],
    narration: 'Nine months later, the peanut butter has not changed. The business behind it has. Her records are with the buyer, and her second roaster is running. Ronald knows exactly who owes him, and he has hired two apprentices.',
  },
  {
    id: 'close', tag: FILM, kind: 'close', shots: [{ image: 's-house', push: 'in' }],
    narration: 'We don’t just support businesses. We help build the systems, capabilities and foundations that enable them to grow.',
  },
]
