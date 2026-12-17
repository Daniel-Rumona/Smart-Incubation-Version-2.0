import { Composition } from 'remotion'
import { calculatePitchMetadata, Pitch } from './pitch/Pitch'
import { calculateShowcaseMetadata, Showcase } from './Showcase'
import { FPS, HEIGHT, WIDTH } from './theme'
import { calculateFoundationsMetadata, Foundations } from './foundations/Foundations'
import { calculateFilmMetadata, Film } from './film/Film'

export const RemotionRoot: React.FC = () => (
  <>
  <Composition
    id="Pitch"
    component={Pitch}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    // Replaced by calculatePitchMetadata, which sizes the pitch to its narration.
    durationInFrames={FPS * 240}
    defaultProps={{ speech: {} }}
    calculateMetadata={calculatePitchMetadata}
  />
  <Composition
    id="Showcase"
    component={Showcase}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    // Replaced by calculateShowcaseMetadata, which sizes the video to the narration and recordings.
    durationInFrames={FPS * 200}
    defaultProps={{ timings: {} }}
    calculateMetadata={calculateShowcaseMetadata}
  />
  {([5, 7, 9] as const).map((cut) => (
    <Composition
      key={cut}
      id={`Foundations${cut}`}
      component={Foundations}
      width={WIDTH}
      height={HEIGHT}
      fps={FPS}
      // Replaced by calculateFoundationsMetadata: exactly 5, 7 or 9 minutes.
      durationInFrames={FPS * 60 * cut}
      defaultProps={{ cut, speech: {}, holds: {} }}
      calculateMetadata={calculateFoundationsMetadata}
    />
  ))}
  <Composition
    id="Film"
    component={Film}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    // Replaced by calculateFilmMetadata: the narration plus air, four minutes at most.
    durationInFrames={FPS * 60 * 4}
    defaultProps={{ speech: {} }}
    calculateMetadata={calculateFilmMetadata}
  />
  </>
)
