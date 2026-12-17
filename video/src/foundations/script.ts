// "Foundations": the Smart Incubation film for Zimbabwe. One story, cut three ways:
//   5 minutes: straight to the point (the scenes tagged 5, with their `short` narration where one is given;
//              a scene can also lend its short line to the 7-minute cut with `shortIn`)
//   7 minutes: extended (tagged 7)
//   9 minutes: everything (tagged 9; every scene is)
// Rutendo and Nzungu Foods are fictional. The live-action scenes (`kind: 'story'`) are motion-graphic stand-ins for
// now; each carries the shot to film (`shoot`), so the real footage replaces it scene for scene.
// The app scenes play recordings of the local demo data (record.mjs, the Zimbabwean "Nhimbe Enterprise Hub").
// The WhatsApp scenes are worded exactly as the bot words things (functions/src/whatsappBot.ts and friends): nothing
// is shown that the platform does not do.
// Narration: node generate-voiceover.ts --foundations → public/voiceover/foundations/<id>.mp3 (and <id>--short.mp3).
// Facts: FinScope MSME Survey Zimbabwe 2022 (FinMark Trust; fieldwork Feb–May 2022, 3,265 business owners).

export type Cut = 5 | 7 | 9

/** The incubation journey, laid like bricks along the bottom of every app scene. */
export const STAGES = ['Apply', 'Assess', 'Plan', 'Support', 'Prove', 'Measure', 'Report'] as const
export type Stage = (typeof STAGES)[number]

export type Clip = { src: string; from: number; to: number; zoom?: { x: number; y: number; scale: number } }

/** The motion-graphic stand-ins for the live-action scenes (StoryScenes.tsx). */
export type Motif = 'foundation' | 'rutendo' | 'notebook' | 'buyer' | 'incubator' | 'gaps' | 'after' | 'ready' | 'incubator-after' | 'montage'

/** One WhatsApp exchange on the phone mock-up (WhatsAppScenes.tsx). */
export type Chat = 'digest' | 'sme' | 'booking' | 'chase' | 'checkback' | 'followup' | 'smartqx'

export type Scene = {
  id: string
  cuts: Cut[]
  narration: string
  /** Shorter narration, used by the 5-minute cut (and by the cuts in `shortIn`, when given). */
  short?: string
  shortIn?: Cut[]
} & (
  | { kind: 'story'; motif: Motif; caption?: string; shoot: string }
  | { kind: 'stat'; figures: { value: string; label: string }[]; source: string }
  | { kind: 'reveal' }
  | { kind: 'journey' }
  | { kind: 'screen'; stage: Stage; label: string; clips: Clip[]; shortClips?: Clip[] }
  | { kind: 'whatsapp'; stage: Stage; chat: Chat; who: string; points: string[] }
  | { kind: 'who' }
  | { kind: 'close' }
)

const FINSCOPE = 'FinScope MSME Survey Zimbabwe 2022, FinMark Trust'

export const SCENES: Scene[] = [
  // ---- Act 1: the ambition -------------------------------------------------------------------------------------
  {
    id: 'foundation',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'foundation',
    shoot:
      'Sunrise, a half-built house on the edge of Harare (Epworth or Ruwa). Close-up: hands lay a brick on a fresh foundation, mortar scraped flat. Slow pull back to reveal starter walls and steel rods against the sky. Sound: trowel, birds, a distant kombi.',
    narration: 'In Zimbabwe, we know how to build. One brick at a time, as the money comes in. And always, foundation first.',
  },
  {
    id: 'rutendo',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'rutendo',
    caption: 'Rutendo · Nzungu Foods · Msasa, Harare',
    shoot:
      'Rutendo (30s) in her small production room in Msasa: peanuts roasting, the grinder running, jars filled and labelled by hand. Her phone buzzes with WhatsApp orders. She loads a box of jars into a car boot for a delivery to a tuck shop. Warm, handheld, natural light.',
    narration:
      'Rutendo makes peanut butter in Msasa, Harare. Orders arrive faster than she can fill them. And she has a plan: a second roaster, two more staff, and a place on supermarket shelves.',
  },
  {
    id: 'owners',
    cuts: [7, 9],
    kind: 'stat',
    figures: [
      { value: '1.6 million', label: 'business owners in Zimbabwe' },
      { value: '6 in 10', label: 'of them are women' },
    ],
    source: FINSCOPE,
    narration: 'She is one of about one point six million business owners in Zimbabwe. Six in ten of them are women.',
  },

  // ---- Act 2: the reality --------------------------------------------------------------------------------------
  {
    id: 'notebook',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'notebook',
    shoot:
      'Night. Rutendo at the kitchen table: a school exercise book of sales, a biscuit tin of receipts, a calculator, her phone scrolling a long WhatsApp chat. She adds a column, crosses it out, starts again. Close-ups of handwriting; a single lamp.',
    narration:
      'But behind the jars, the business lives in an exercise book, a tin of receipts and a hundred WhatsApp chats. How much did she really make last month? Which product earns the most? She works harder every month, and still cannot see her business clearly.',
    short:
      'But behind the jars, the business lives in an exercise book, a tin of receipts and a hundred WhatsApp chats. She works harder every month, and still cannot see her business clearly.',
    shortIn: [5, 7],
  },
  {
    id: 'buyer',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'buyer',
    shoot:
      "A buyer's office (no real retailer branding). The buyer slides a checklist across the desk: twelve months of financial records, a business plan, a food-safety certificate. Rutendo reads it. Hold on her face: she knows the product is good.",
    narration:
      'Then the opportunity arrives. A buyer asks for a year of financial records, a business plan, and proof she can deliver at scale. She has the product. She cannot prove the business behind it.',
  },
  {
    id: 'records',
    cuts: [5, 7, 9],
    kind: 'stat',
    figures: [
      { value: '8%', label: 'have a written business plan' },
      { value: '21%', label: 'keep up-to-date financial records' },
    ],
    source: FINSCOPE,
    narration:
      'She is not alone. Only eight percent of Zimbabwe’s small businesses have a written business plan. Only about one in five keeps up-to-date financial records.',
  },
  {
    id: 'incubator',
    cuts: [5, 7, 9],
    shortIn: [5, 7],
    kind: 'story',
    motif: 'incubator',
    shoot:
      "An incubator's office in Harare. Tatenda, a business development officer, at a desk of folders and a laptop full of spreadsheets; three WhatsApp groups pinging. A partner's email: 'Progress report for the quarter?' He rubs his eyes.",
    narration:
      'And the people helping businesses like Rutendo’s face the same problem. An incubator supporting dozens of businesses runs on spreadsheets, folders and WhatsApp groups. Who needs what? What was done? What changed? When a partner asks, the answers take weeks.',
    short:
      'The people supporting businesses like hers face the same problem: spreadsheets, folders and WhatsApp groups. When a partner asks what changed, the answer takes weeks.',
  },
  {
    id: 'gaps',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'gaps',
    shoot: 'Back to the foundation from the opening, at dusk: gaps between the bricks. Slow push in.',
    narration: 'The problem is rarely potential. It is what lies underneath: structure, support, and a clear picture of where the business stands.',
  },

  // ---- Act 3: the intervention ---------------------------------------------------------------------------------
  {
    id: 'reveal',
    cuts: [5, 7, 9],
    kind: 'reveal',
    narration:
      'What if business development was connected, structured and measurable, with every assessment, every piece of support and every result laid on the one before? This is Smart Incubation.',
  },
  {
    id: 'journey',
    cuts: [5, 7, 9],
    // The bricks on screen name all seven stages, so every cut uses the short line.
    shortIn: [5, 7, 9],
    kind: 'journey',
    narration:
      'It is one platform for incubators and enterprise development organisations, and it takes every business through the same journey: apply, assess, plan, support, prove, measure and report. Here is how it worked for Rutendo.',
    short: 'One platform takes every business through the same journey, from application to results. Here is how it worked for Rutendo.',
  },
  {
    id: 'apply',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Apply',
    label: 'Applications',
    clips: [{ src: 'f-apply', from: 0.5, to: 16.9 }],
    shortClips: [{ src: 'f-apply', from: 3.2, to: 16.9 }],
    narration:
      'It starts with an application. Rutendo applies online. The incubator sees every applicant in one place, with the same information for each, and records every decision with its reason.',
    short: 'It starts with an application. The incubator sees every applicant in one place, and records every decision with its reason.',
  },
  {
    id: 'assess',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Assess',
    label: 'Assessment',
    clips: [{ src: 'f-assess', from: 0.5, to: 17.5 }],
    shortClips: [{ src: 'f-assess', from: 1.0, to: 13.5 }],
    narration:
      'Next, the assessment. Her strengths, weaknesses and risks are mapped area by area, so the gaps are clear: her finances, her marketing, and food safety, which any supermarket will check first.',
    short: 'Next, the assessment. Her strengths, weaknesses and risks are mapped area by area, so the gaps are clear.',
  },
  {
    id: 'plan',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Plan',
    label: 'Growth plan',
    clips: [{ src: 'f-plan', from: 0.5, to: 18.4 }],
    shortClips: [{ src: 'f-plan', from: 0.5, to: 10.0 }],
    narration:
      'Each gap becomes part of a growth plan: a cash-flow and budgeting workshop, a marketing strategy, a food-safety audit. Rutendo and the incubator both sign it, so everyone agrees what success looks like.',
    short: 'Each gap becomes part of a growth plan, and Rutendo and the incubator both sign it.',
  },
  {
    id: 'assign',
    cuts: [7, 9],
    kind: 'screen',
    stage: 'Support',
    label: 'Assigning support',
    clips: [{ src: 'f-assign', from: 1.0, to: 16.3 }],
    narration: 'Every piece of support goes to the right expert, with a deadline and a clear target, across finance, marketing, people and safety.',
  },
  {
    id: 'consultant',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Support',
    label: 'Consultant workspace',
    clips: [{ src: 'f-consultant', from: 0.5, to: 11.5 }],
    narration: 'Farai, one of her consultants, sees exactly what is assigned to him, and updates his progress as the work happens.',
  },
  {
    id: 'books',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Support',
    label: 'Bookkeeping in Qx-Core',
    clips: [{ src: 'f-qx', from: 0.5, to: 10.5, zoom: { x: 0.57, y: 0.42, scale: 1.3 } }],
    narration: 'And her books leave the exercise book behind: in Qx-Core, she keeps them just by chatting.',
  },
  {
    id: 'digest',
    cuts: [9],
    kind: 'whatsapp',
    stage: 'Support',
    chat: 'digest',
    who: 'Tatenda · programme team',
    points: ['A summary every morning at 07:00', 'Overdue and due-soon support', 'A link straight to it'],
    narration:
      'Nobody has to chase by hand. Every morning, the programme team gets a WhatsApp summary of what is overdue or due soon, with a link straight to it.',
  },
  {
    id: 'optin',
    cuts: [9],
    kind: 'screen',
    stage: 'Support',
    label: 'WhatsApp updates',
    clips: [{ src: 'f-optin', from: 1.5, to: 14.6 }],
    narration: 'WhatsApp updates are her choice. Rutendo switches them on with her own number, and she can reply STOP at any time.',
  },
  {
    id: 'phones',
    cuts: [7, 9],
    kind: 'stat',
    figures: [{ value: '81%', label: 'of small businesses already use technology, mostly a mobile phone' }],
    source: FINSCOPE,
    narration: 'Eight in ten Zimbabwean small businesses already use technology, mostly the phone in their pocket. So Smart Incubation works where they already are: on WhatsApp.',
  },
  {
    id: 'whatsapp-sme',
    cuts: [5, 7, 9],
    kind: 'whatsapp',
    stage: 'Support',
    chat: 'sme',
    who: 'Rutendo · business owner',
    points: ['Say hi, get a menu', 'Her plan, support and progress', 'Questions in her own words'],
    narration:
      'Rutendo keeps track from her phone. She says hi on WhatsApp, taps My interventions, and sees each piece of support and how far along it is. Then she asks, in her own words, what she has coming up, and gets her next session.',
  },
  {
    id: 'booking',
    cuts: [9],
    kind: 'whatsapp',
    stage: 'Support',
    chat: 'booking',
    who: 'Tatenda · programme team',
    points: ['Staff ask in plain words', 'The assistant prepares it', 'Nothing changes without Confirm and a PIN'],
    narration:
      'Staff can run the programme from the road. Tatenda types: book a session with Nzungu Foods on Thursday at ten. The assistant prepares it, and nothing changes until he confirms and enters his PIN.',
  },
  {
    id: 'evidence',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Prove',
    label: 'Proof of work',
    clips: [{ src: 'f-evidence', from: 0.5, to: 15.8 }],
    narration:
      'When the work is done, the proof goes in: a signed register, a photo, a document. Nothing is marked complete without it, and nothing gets lost in someone’s inbox.',
  },
  {
    id: 'compliance',
    cuts: [9],
    kind: 'screen',
    stage: 'Prove',
    label: 'Compliance documents',
    clips: [{ src: 'f-compliance', from: 0.5, to: 17.0 }],
    narration:
      'Her company documents live there too, from her national ID to her ZIMRA tax clearance, each checked by the incubator, with its expiry date tracked.',
  },
  {
    id: 'chase',
    cuts: [9],
    kind: 'whatsapp',
    stage: 'Measure',
    chat: 'chase',
    who: 'Rutendo · business owner',
    points: ['One click on the risk register', 'A reminder on WhatsApp', 'The team sees when it is read'],
    narration:
      'If her monthly figures are missing, one click on the risk register sends Rutendo a reminder on WhatsApp, and the team can see when she has read it.',
  },
  {
    id: 'measure',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Measure',
    label: 'Monthly figures',
    // Ends on the currency choice: amounts show in US dollars, ZiG or rand, as the incubator sets it. Shown, not said.
    clips: [
      { src: 'f-measure', from: 6.0, to: 17.5 },
      { src: 'f-currency', from: 3.0, to: 12.5, zoom: { x: 0.5, y: 0.52, scale: 1.5 } },
    ],
    narration: 'Every month, Rutendo records the numbers that matter, revenue and jobs, with evidence. For the first time, she can see her business on one screen.',
  },
  {
    id: 'checkback',
    cuts: [7, 9],
    kind: 'whatsapp',
    stage: 'Measure',
    chat: 'checkback',
    who: 'Rutendo · business owner',
    points: ['Did the support change anything?', 'One tap: Yes, Partly or No', 'A short note, in her words'],
    narration:
      'Weeks later, Rutendo is asked on WhatsApp whether the support changed anything in her business. One tap and a short note, and it is recorded.',
  },
  {
    id: 'followup',
    cuts: [9],
    kind: 'whatsapp',
    stage: 'Measure',
    chat: 'followup',
    who: 'Farai · consultant',
    points: ['The consultant checks too', 'Achieved, partially or not yet', 'Every result checked twice'],
    narration: 'Her consultant confirms it from his side as well, so every result is checked twice: once by the business, and once by the expert.',
  },
  {
    id: 'twin',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Measure',
    label: 'Digital twin',
    clips: [{ src: 'f-twin', from: 0.5, to: 31.0 }],
    shortClips: [{ src: 'f-twin', from: 8.0, to: 29.0 }],
    narration:
      'Her records also build a digital twin of Nzungu Foods: six months played back, and six ahead. Red weeks show a risk before it happens. Ask the twin for the fastest way to be funding-ready, and it switches on the moves that get there.',
    short: 'Her records also build a digital twin of the business: the months behind her, the months ahead, and the fastest way to be ready for funding.',
  },
  {
    id: 'training',
    cuts: [9],
    kind: 'screen',
    stage: 'Support',
    label: 'Courses',
    clips: [{ src: 'f-training', from: 0.5, to: 11.1 }],
    narration: 'Learning sits beside the support: short courses on cash flow and record keeping, which Rutendo works through between sessions.',
  },
  {
    id: 'monitor',
    cuts: [7, 9],
    kind: 'screen',
    stage: 'Report',
    label: 'Monitoring',
    clips: [{ src: 'f-monitor', from: 0.5, to: 11.1 }],
    narration: 'The incubator sees every business at once: what is on track, what is held up and why, and who needs help today.',
  },
  {
    id: 'report',
    cuts: [5, 7, 9],
    kind: 'screen',
    stage: 'Report',
    label: 'Impact',
    clips: [{ src: 'f-report', from: 0.5, to: 15.6 }],
    narration:
      'And when a funder or partner asks what changed, the answer is ready: support delivered, revenue before and after, and jobs created, for every business in the programme.',
  },
  {
    id: 'director',
    cuts: [9],
    kind: 'screen',
    stage: 'Report',
    label: 'Director',
    clips: [{ src: 'f-director', from: 0.5, to: 8.5 }],
    narration: 'Directors see every programme on one page, with the things that need their attention spelled out.',
  },
  {
    id: 'funder',
    cuts: [9],
    kind: 'screen',
    stage: 'Report',
    label: 'Development partner',
    clips: [{ src: 'f-funder', from: 0.5, to: 10.6 }],
    narration: 'And development partners follow the businesses they back as it happens, without waiting for the end of the quarter.',
  },

  // ---- Act 4: the transformation -------------------------------------------------------------------------------
  {
    id: 'after',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'after',
    caption: 'Nine months later',
    shoot:
      'Same production room, nine months on: labelled shelves, a second roaster, two staff in hairnets and aprons. Rutendo at a laptop, her monthly revenue chart on screen. A food-safety certificate on the wall. Morning light.',
    narration:
      'Nine months later, the peanut butter has not changed. The business behind it has. Her books are up to date. She knows her costs, her margins and her best-selling jars. And her production room has passed its food-safety audit.',
    short:
      'Nine months later, the peanut butter has not changed. The business behind it has. Her books are up to date, she knows her margins, and her production room has passed its food-safety audit.',
    shortIn: [5, 7],
  },
  {
    id: 'ready',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'ready',
    shoot: 'Rutendo emails the buyer a clean PDF report from her laptop, closes it, and goes back to the line with her team. A small smile. No celebration: just ready.',
    narration: 'So when the next buyer asks for her records, she sends them that afternoon. Whatever they decide, she is ready for the conversation.',
  },
  {
    id: 'incubator-after',
    cuts: [7, 9],
    kind: 'story',
    motif: 'incubator-after',
    shoot: "Tatenda's desk, now clear. He opens the impact report, exports it, and sends it to the partner before his tea goes cold.",
    narration: 'And for the incubator, a report that took weeks now takes minutes, because the evidence built up while the work was being done.',
  },

  // ---- Act 5: the bigger picture -------------------------------------------------------------------------------
  {
    id: 'montage',
    cuts: [5, 7, 9],
    kind: 'story',
    motif: 'montage',
    shoot:
      'Montage, one beat each, morning light: drip-irrigated greens in Goromonzi; a metal fabrication workshop in Belmont, Bulawayo; a tailor at her machine in Sakubva, Mutare; a solar installer on a roof in Gweru; a poultry farmer in Chinhoyi. End on the opening foundation, now with walls.',
    narration:
      'Across Zimbabwe, from Goromonzi to Bulawayo to Mutare, the ambition is already there. What makes the difference is what lies underneath it.',
  },
  {
    id: 'who',
    cuts: [7, 9],
    kind: 'who',
    narration:
      'For incubators, enterprise development agencies, government programmes and development partners: one platform to onboard, assess, support, measure and report on every business you serve.',
  },
  {
    id: 'close',
    cuts: [5, 7, 9],
    kind: 'close',
    narration: 'We don’t just support businesses. We help build the systems, capabilities and foundations that enable them to grow.',
  },
]

/** The scenes of one cut, with the narration that cut uses. */
export const cutScenes = (cut: Cut) =>
  SCENES.filter((scene) => scene.cuts.includes(cut)).map((scene) => {
    const useShort = Boolean(scene.short) && (scene.shortIn ?? [5]).includes(cut)
    return {
      ...scene,
      narration: useShort ? (scene.short as string) : scene.narration,
      voice: `foundations/${scene.id}${useShort ? '--short' : ''}`,
      clips: scene.kind === 'screen' ? (useShort && scene.shortClips ? scene.shortClips : scene.clips) : undefined,
    }
  })
