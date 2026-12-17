// Photoreal stills for Foundations, made with Gemini image generation (GEMINI_API_KEY in video/.env, never printed).
//   node photoreal.mjs <name> "<prompt>" [ref1,ref2]   → public/photoreal/<name>.png
// References (names of earlier stills) keep a character's face the same from shot to shot.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const env = Object.fromEntries(readFileSync(new URL('./.env', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^"|"$/g, '')]))
const [name, prompt, refs = ''] = process.argv.slice(2)
const MODEL = process.env.IMAGE_MODEL || 'gemini-3.1-flash-image'
const parts = refs.split(',').filter(Boolean).map((ref) => ({ inlineData: { mimeType: 'image/png', data: readFileSync(new URL(`./public/photoreal/${ref}.png`, import.meta.url)).toString('base64') } }))
parts.push({ text: `${prompt}\n\nPhotorealistic cinematic film still, 16:9 landscape, natural light, shallow depth of field, shot on a cinema camera, warm grade. No text, no captions, no logos, no watermarks.` })
const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
  body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9' } } }),
})
const json = await res.json()
if (!res.ok) { console.error('error', res.status, JSON.stringify(json.error ?? json).slice(0, 400)); process.exit(1) }
const image = json.candidates?.[0]?.content?.parts?.find((part) => part.inlineData)
if (!image) { console.error('no image', JSON.stringify(json).slice(0, 400)); process.exit(1) }
const out = new URL(`./public/photoreal/${name}.png`, import.meta.url)
writeFileSync(out, Buffer.from(image.inlineData.data, 'base64'))
console.log('saved', name, existsSync(out))
