// Renders checking stills of a Foundations cut: one or more frames inside each scene.
// node stills.mjs <cut> <outDir> [sceneId[@share],...]
import { bundle } from '@remotion/bundler'
import { renderStill, selectComposition } from '@remotion/renderer'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const [cut = '9', outDir = 'out/stills', only = ''] = process.argv.slice(2)
const serveUrl = await bundle({ entryPoint: path.join(here, 'src/index.ts') })
const composition = await selectComposition({ serveUrl, id: `Foundations${cut}` })
const { speech, holds } = composition.props
const { cutScenes } = await import('./src/foundations/script.ts')
const scenes = cutScenes(Number(cut))
const LEAD = 12, TAIL = 18, T = 15
let cursor = 0
const plan = []
for (const scene of scenes) {
  const length = LEAD + Math.abs(speech[scene.id]) + TAIL + holds[scene.id]
  plan.push({ id: scene.id, start: cursor, length })
  cursor += length - T
}
console.log(`Foundations${cut}: ${composition.durationInFrames} frames (${(composition.durationInFrames / 30 / 60).toFixed(2)} min)`)
const wanted = only ? only.split(',') : plan.map((p) => `${p.id}@0.6`)
for (const entry of wanted) {
  const [id, share = '0.6'] = entry.split('@')
  const scene = plan.find((p) => p.id === id)
  if (!scene) { console.log('no scene', id); continue }
  const frame = scene.start + Math.round(scene.length * Number(share))
  const output = path.join(outDir, `${cut}-${id}-${share}.png`)
  await renderStill({ serveUrl, composition, frame, output })
  console.log(output)
}
