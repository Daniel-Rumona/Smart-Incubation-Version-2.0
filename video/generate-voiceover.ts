// Generates one narration MP3 per scene with ElevenLabs: public/voiceover/<scene id>.mp3 for the walkthrough,
// public/voiceover/pitch/<scene id>.mp3 for the pitch (--pitch), and public/voiceover/foundations/<scene id>.mp3
// (plus <scene id>--short.mp3 for the 5-minute cut's shorter lines) for the Zimbabwe film (--foundations).
// Reads ELEVENLABS_API_KEY (and optional VOICE_ID / MODEL_ID) from video/.env.
// (--film: the four-minute film, public/voiceover/film/<scene id>.mp3.)
// Run: node generate-voiceover.ts            (skips scenes whose MP3 already exists)
//      node generate-voiceover.ts --force    (regenerates all of them)
//      node generate-voiceover.ts intro kpis (regenerates just those scenes)
//      node generate-voiceover.ts --pitch    (the same, for the pitch's scenes)
//      node generate-voiceover.ts --foundations [scene ids]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { SCENES as FILM } from './src/film/script.ts'
import { SCENES as FOUNDATIONS } from './src/foundations/script.ts'
import { PITCH } from './src/pitch/script.ts'
import { SCENES } from './src/script.ts'

const env = Object.fromEntries(
  readFileSync(new URL('./.env', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((line) => /^\s*[A-Z_]+\s*=/.test(line))
    .map((line) => {
      const [key, ...rest] = line.split('=')
      return [key.trim(), rest.join('=').trim()]
    }),
)

const apiKey = env.ELEVENLABS_API_KEY
if (!apiKey) throw new Error('ELEVENLABS_API_KEY is missing from video/.env')
const args = process.argv.slice(2)
const force = args.includes('--force')
const pitch = args.includes('--pitch')
const film = args.includes('--film')
// The four-minute film is read by the same voice as the longer Foundations cuts, but livelier (below).
const foundations = args.includes('--foundations') || film
const only = args.filter((arg) => !arg.startsWith('--'))

// "Alice" (clear, educational, British) for the walkthrough and pitch. The Zimbabwe film is read by "Thandi", a
// Southern African professional voice (trained on real recordings, so it sounds the least synthetic); the other
// candidates tried were Katlego, Claire and Cheyenne. FOUNDATIONS_VOICE_ID in .env swaps it.
const voiceId = foundations ? env.FOUNDATIONS_VOICE_ID || 'BcpjRWrYhDBHmOnetmBl' : env.ELEVENLABS_VOICE_ID || 'Xb7hH8MSUJpSbSDYk0k2'
// Multilingual v2 rather than the app's Turbo model: narration is generated once, so quality matters more than latency.
const modelId = env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2'

const outDir = new URL(film ? './public/voiceover/film/' : foundations ? './public/voiceover/foundations/' : pitch ? './public/voiceover/pitch/' : './public/voiceover/', import.meta.url)
mkdirSync(outDir, { recursive: true })
// The walkthrough is read at a calm pace (0.9); the pitch at normal speed (1.0); the longer cuts a touch slower and
// warmer. The four-minute film is livelier: a little quicker, more expressive, with more lift from line to line.
const pace = film ? { speed: 1.03, style: 0.55, stability: 0.32 } : foundations ? { speed: 0.95, style: 0.25, stability: 0.45 } : pitch ? { speed: 1.0, style: 0.3 } : { speed: 0.9, style: 0.2 }

type Line = { id: string; text: string; before?: string; after?: string }
const lines: Line[] = film
  ? FILM.map((scene, index) => ({ id: scene.id, text: scene.say ?? scene.narration, before: FILM[index - 1]?.narration, after: FILM[index + 1]?.narration }))
  : foundations
  ? FOUNDATIONS.flatMap((scene, index) => {
      // The lines either side, so each clip keeps the flow of the film rather than starting cold.
      const before = FOUNDATIONS[index - 1]?.narration
      const after = FOUNDATIONS[index + 1]?.narration
      return [
        { id: scene.id, text: scene.narration, before, after },
        ...(scene.short ? [{ id: `${scene.id}--short`, text: scene.short, before, after }] : []),
      ]
    })
  : (pitch ? PITCH : SCENES).map((scene) => ({ id: scene.id, text: scene.narration }))

for (const line of lines) {
  const file = new URL(`${line.id}.mp3`, outDir)
  const wanted = only.length ? only.includes(line.id) || only.includes(line.id.replace(/--short$/, '')) : force || !existsSync(file)
  // A pitch chapter card is silent.
  if (!wanted || !line.text) continue

  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: line.text,
      model_id: modelId,
      voice_settings: { stability: 0.5, similarity_boost: 0.75, ...pace },
      ...(line.before ? { previous_text: line.before } : {}),
      ...(line.after ? { next_text: line.after } : {}),
    }),
  })
  if (!response.ok) throw new Error(`ElevenLabs ${response.status} for ${line.id}: ${(await response.text()).slice(0, 300)}`)

  writeFileSync(file, Buffer.from(await response.arrayBuffer()))
  console.log(`saved ${film ? 'voiceover/film' : foundations ? 'voiceover/foundations' : pitch ? 'voiceover/pitch' : 'voiceover'}/${line.id}.mp3`)
}
