import { Audio } from '@remotion/media'
import { linearTiming, TransitionSeries } from '@remotion/transitions'
import { fade } from '@remotion/transitions/fade'
import { ALL_FORMATS, Input, UrlSource } from 'mediabunny'
import { Fragment } from 'react'
import { CalculateMetadataFunction, interpolate, Sequence, staticFile } from 'remotion'
import { FPS, LEAD_IN_FRAMES, TAIL_FRAMES } from '../theme'
import { CloseScene, JourneyScene, RevealScene, ScreenScene, StatScene, WhoScene } from './Scenes'
import { cutScenes, type Cut, type Scene } from './script'
import { StoryScene } from './StoryScenes'
import { WhatsAppScene } from './WhatsAppScenes'

// "Foundations", cut three ways. Each scene lasts as long as its narration plus a little air; the air is shared out
// so each cut runs exactly 5, 7 or 9 minutes, more of it where the eye needs time (a story beat, a phone, a number).

export type FoundationsProps = { cut: Cut; speech: Record<string, number>; holds: Record<string, number> }

const TRANSITION = 15
type CutScene = ReturnType<typeof cutScenes>[number]

// How much of the spare time each kind of scene takes, relative to the others.
const WEIGHT: Record<Scene['kind'], number> = { story: 3, whatsapp: 4, stat: 2.5, reveal: 2.5, journey: 1.5, screen: 1, who: 1.5, close: 3 }
// Every scene gets at least this much air after the voice; the close holds its end card.
const MIN_HOLD: Partial<Record<Scene['kind'], number>> = { close: 90, reveal: 24, stat: 12, story: 8, whatsapp: 24 }

const voiceUrl = (voice: string) => staticFile(`voiceover/${voice}.mp3`)
const seconds = (url: string) => new Input({ formats: ALL_FORMATS, source: new UrlSource(url) }).computeDuration().catch(() => null)
const estimate = (text: string) => Math.ceil((text.split(/\s+/).length / 2.5) * FPS)

const sceneFrames = (scene: CutScene, speech: number, hold: number) => LEAD_IN_FRAMES + speech + TAIL_FRAMES + hold

export const calculateFoundationsMetadata: CalculateMetadataFunction<FoundationsProps> = async ({ props }) => {
  const scenes = cutScenes(props.cut)
  const speech: Record<string, number> = {}
  await Promise.all(scenes.map(async (scene) => {
    const length = await seconds(voiceUrl(scene.voice))
    speech[scene.id] = length ? Math.ceil(length * FPS) : -estimate(scene.narration)
  }))
  const target = props.cut * 60 * FPS
  const base = scenes.reduce((sum, scene) => sum + sceneFrames(scene, Math.abs(speech[scene.id]), MIN_HOLD[scene.kind] ?? 0), 0) - TRANSITION * (scenes.length - 1)
  const spare = Math.max(0, target - base)
  const weights = scenes.reduce((sum, scene) => sum + WEIGHT[scene.kind], 0)
  const holds: Record<string, number> = {}
  let given = 0
  scenes.forEach((scene, index) => {
    const share = index === scenes.length - 1 ? spare - given : Math.floor((spare * WEIGHT[scene.kind]) / weights)
    given += share
    holds[scene.id] = (MIN_HOLD[scene.kind] ?? 0) + share
  })
  return { durationInFrames: Math.max(base, target), props: { ...props, speech, holds } }
}

const render = (scene: CutScene, speechFrames: number) => {
  switch (scene.kind) {
    case 'story': return <StoryScene motif={scene.motif} caption={scene.caption} speechFrames={speechFrames} />
    case 'stat': return <StatScene figures={scene.figures} source={scene.source} speechFrames={speechFrames} />
    case 'reveal': return <RevealScene speechFrames={speechFrames} />
    case 'journey': return <JourneyScene speechFrames={speechFrames} short={scene.voice.endsWith('--short')} />
    case 'screen': return <ScreenScene stage={scene.stage} label={scene.label} clips={scene.clips ?? []} />
    case 'whatsapp': return <WhatsAppScene chat={scene.chat} stage={scene.stage} who={scene.who} points={scene.points} speechFrames={speechFrames} />
    case 'who': return <WhoScene speechFrames={speechFrames} />
    case 'close': return <CloseScene speechFrames={speechFrames} />
  }
}

// ---- Music ------------------------------------------------------------------------------------------------------------
// Short generated beds (public/music, 22 s each), chained with 3-second crossfades: open for the ambition, problem for
// the reality, build for the platform, finale for the change and the close. Gains keep them about 13 dB under the voice.

const BED_FRAMES = 22 * FPS
const CROSSFADE = 3 * FPS
const BEDS = {
  open: [['open-1', 0.133], ['open-2', 0.12]],
  problem: [['problem-1', 0.37], ['problem-2', 0.37], ['problem-3', 0.37]],
  build: [['build-1', 0.08], ['build-2', 0.1], ['build-3', 0.065]],
  finale: [['finale-1', 0.091], ['finale-2', 0.12]],
} as const
export type Mood = keyof typeof BEDS
// The first scene of each act, and the music it starts.
const ACTS: [string, Mood][] = [['foundation', 'open'], ['notebook', 'problem'], ['reveal', 'build'], ['after', 'finale']]

const Bed: React.FC<{ name: string; gain: number; length: number; fadeIn: boolean; fadeOut: boolean }> = ({ name, gain, length, fadeIn, fadeOut }) => (
  <Audio
    src={staticFile(`music/${name}.mp3`)}
    volume={(frame) => gain
      * (fadeIn ? interpolate(frame, [0, CROSSFADE], [0, 1], { extrapolateRight: 'clamp' }) : 1)
      * (fadeOut ? interpolate(frame, [length - CROSSFADE, length], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1)}
  />
)

export const Music: React.FC<{ starts: Record<string, number>; total: number; acts?: [string, Mood][] }> = ({ starts, total, acts: cues = ACTS }) => {
  const acts = cues.filter(([id]) => starts[id] !== undefined).map(([id, mood], index, list) => ({
    mood, from: starts[id], to: index === list.length - 1 ? total : starts[list[index + 1][0]] + CROSSFADE,
  }))
  const pieces: { key: string; name: string; gain: number; from: number; length: number }[] = []
  acts.forEach(({ mood, from, to }) => {
    let at = from
    let index = 0
    while (at < to - CROSSFADE) {
      const [name, gain] = BEDS[mood][index % BEDS[mood].length]
      const length = Math.min(BED_FRAMES, to - at)
      pieces.push({ key: `${mood}-${index}`, name, gain, from: at, length })
      at += BED_FRAMES - CROSSFADE
      index += 1
    }
  })
  return (
    <>
      {pieces.map((piece, index) => (
        <Sequence key={piece.key} from={piece.from} durationInFrames={piece.length} name={`Music ${piece.name}`}>
          <Bed name={piece.name} gain={piece.gain} length={piece.length} fadeIn={index > 0} fadeOut={index < pieces.length - 1 || piece.from + piece.length >= total} />
        </Sequence>
      ))}
    </>
  )
}

export const Foundations: React.FC<FoundationsProps> = ({ cut, speech, holds }) => {
  const scenes = cutScenes(cut)
  const lengths = scenes.map((scene) => sceneFrames(scene, Math.abs(speech[scene.id] ?? estimate(scene.narration)), holds[scene.id] ?? 0))
  const starts: Record<string, number> = {}
  let cursor = 0
  scenes.forEach((scene, index) => {
    starts[scene.id] = cursor
    cursor += lengths[index] - TRANSITION
  })
  const total = cursor + TRANSITION
  return (
    <>
      <TransitionSeries>
        {scenes.map((scene, index) => {
          const spoken = speech[scene.id] ?? -estimate(scene.narration)
          return (
            <Fragment key={scene.id}>
              {index > 0 && <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />}
              <TransitionSeries.Sequence name={scene.id} durationInFrames={lengths[index]}>
                {render(scene, Math.abs(spoken))}
                {spoken > 0 && (
                  <Sequence from={LEAD_IN_FRAMES} name="Narration">
                    <Audio src={voiceUrl(scene.voice)} />
                  </Sequence>
                )}
              </TransitionSeries.Sequence>
            </Fragment>
          )
        })}
      </TransitionSeries>
      <Music starts={starts} total={total} />
    </>
  )
}
