import { Audio } from '@remotion/media'
import { linearTiming, TransitionSeries } from '@remotion/transitions'
import { fade } from '@remotion/transitions/fade'
import { ALL_FORMATS, Input, UrlSource } from 'mediabunny'
import { Fragment } from 'react'
import { CalculateMetadataFunction, Sequence, staticFile } from 'remotion'
import { Music, type Mood } from '../foundations/Foundations'
import { FPS, LEAD_IN_FRAMES, TAIL_FRAMES } from '../theme'
import { CloseScene, DoorsScene, LEAD_FRAMES, PhoneScene, ScreenScene, StatScene, StoryScene, TitleScene } from './FilmScenes'
import { SCENES, type Scene } from './script'

// "Foundations", four minutes at most. Each scene lasts as long as its narration plus a little air: more where
// the eye needs it (a phone conversation, a number), and the end card's hold on the close.

export type FilmProps = { speech: Record<string, number> }

const TRANSITION = 15
const LIMIT = 4 * 60 * FPS

const HOLD: Record<Scene['kind'], number> = { story: 8, stat: 24, title: 18, doors: 30, screen: 4, phone: 40, close: 150 }

const voiceUrl = (id: string) => staticFile(`voiceover/film/${id}.mp3`)
const seconds = (url: string) => new Input({ formats: ALL_FORMATS, source: new UrlSource(url) }).computeDuration().catch(() => null)
const estimate = (text: string) => Math.ceil((text.split(/\s+/).length / 2.5) * FPS)

const sceneFrames = (scene: Scene, speech: number) => {
  const base = LEAD_IN_FRAMES + speech + TAIL_FRAMES + HOLD[scene.kind]
  // A lead photo plays before the screen; the voice runs over both, so it needs no extra time unless the voice is short.
  return scene.kind === 'screen' && scene.lead ? Math.max(base, LEAD_FRAMES + 150) : base
}

const lengths = (speech: Record<string, number>) => SCENES.map((scene) => sceneFrames(scene, speech[scene.id] ?? estimate(scene.narration)))

export const calculateFilmMetadata: CalculateMetadataFunction<FilmProps> = async ({ props }) => {
  const speech: Record<string, number> = {}
  await Promise.all(SCENES.map(async (scene) => {
    const length = await seconds(voiceUrl(scene.id))
    speech[scene.id] = length ? Math.ceil(length * FPS) : estimate(scene.narration)
  }))
  const total = lengths(speech).reduce((sum, length) => sum + length, 0) - TRANSITION * (SCENES.length - 1)
  if (total > LIMIT) console.warn(`Film runs ${(total / FPS).toFixed(1)} s, over four minutes`)
  return { durationInFrames: total, props: { ...props, speech } }
}

const render = (scene: Scene, speechFrames: number) => {
  switch (scene.kind) {
    case 'story': return <StoryScene scene={scene} speechFrames={speechFrames} />
    case 'stat': return <StatScene scene={scene} speechFrames={speechFrames} />
    case 'title': return <TitleScene scene={scene} speechFrames={speechFrames} />
    case 'doors': return <DoorsScene scene={scene} speechFrames={speechFrames} />
    case 'screen': return <ScreenScene scene={scene} speechFrames={speechFrames} />
    case 'phone': return <PhoneScene scene={scene} speechFrames={speechFrames} />
    case 'close': return <CloseScene scene={scene} speechFrames={speechFrames} />
  }
}

// Music: the ambition, then the problem from the books on, the build from the first answer, and the finale.
const ACTS: [string, Mood][] = [['foundation', 'open'], ['books', 'problem'], ['qx-pos', 'build'], ['after', 'finale']]

export const Film: React.FC<FilmProps> = ({ speech }) => {
  const frames = lengths(speech)
  const starts: Record<string, number> = {}
  let cursor = 0
  SCENES.forEach((scene, index) => {
    starts[scene.id] = cursor
    cursor += frames[index] - TRANSITION
  })
  const total = cursor + TRANSITION
  return (
    <>
      <TransitionSeries>
        {SCENES.map((scene, index) => (
          <Fragment key={scene.id}>
            {index > 0 && <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />}
            <TransitionSeries.Sequence name={scene.id} durationInFrames={frames[index]}>
              {render(scene, speech[scene.id] ?? estimate(scene.narration))}
              <Sequence from={LEAD_IN_FRAMES} name="Narration">
                <Audio src={voiceUrl(scene.id)} />
              </Sequence>
            </TransitionSeries.Sequence>
          </Fragment>
        ))}
      </TransitionSeries>
      <Music starts={starts} total={total} acts={ACTS} />
    </>
  )
}
