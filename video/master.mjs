// Lifts a rendered film's sound to a set loudness (default -16 LUFS, a gentle lift; YouTube's own level is -14),
// with peaks kept under -1.5 dB, and keeps the picture as it is. Two passes of ffmpeg's loudnorm: measure, then apply.
// node master.mjs out/Foundations-4min.mp4 out/Foundations-4min-master.mp4 [-16]
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const [input, output, level = '-16'] = process.argv.slice(2)
if (!input || !output) throw new Error('usage: node master.mjs <input.mp4> <output.mp4> [LUFS]')
const ffmpeg = path.resolve('node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe')
const target = `I=${level}:TP=-1.5:LRA=11`

const loudness = (file, filter) => {
  const run = spawnSync(ffmpeg, ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', filter, '-f', 'null', '-'], { encoding: 'utf8' })
  return JSON.parse(run.stderr.slice(run.stderr.lastIndexOf('{'), run.stderr.lastIndexOf('}') + 1))
}

const stats = loudness(input, `loudnorm=${target}:print_format=json`)
console.log(`before: ${stats.input_i} LUFS, peak ${stats.input_tp} dB`)
const measured = `measured_I=${stats.input_i}:measured_TP=${stats.input_tp}:measured_LRA=${stats.input_lra}:measured_thresh=${stats.input_thresh}:offset=${stats.target_offset}`
const apply = spawnSync(ffmpeg, [
  '-hide_banner', '-y', '-loglevel', 'error', '-i', input,
  '-af', `loudnorm=${target}:${measured},aresample=48000`,
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', output,
], { stdio: ['ignore', 'inherit', 'inherit'] })
if (apply.status !== 0) process.exit(apply.status ?? 1)
const after = loudness(output, 'loudnorm=print_format=json')
console.log(`after: ${after.input_i} LUFS, peak ${after.input_tp} dB -> ${output}`)
