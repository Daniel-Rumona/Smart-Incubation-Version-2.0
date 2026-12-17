// LOCAL emulators only. Chiedza Moyo answers Ronald Sibanda's latest request with a plan, exactly as she would
// from /consultant/requests (sendConnectionPlan), so the Foundations film can show him accepting it (video/record.mjs,
// r-accept). Run after the r-find shot has sent the request:   node scripts/stage-marketplace-plan.mjs
import { createRequire } from 'node:module'

Object.assign(process.env, { FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', GCLOUD_PROJECT: 'demo-smartinc' })
delete process.env.GOOGLE_APPLICATION_CREDENTIALS
const require = createRequire(new URL('../functions/package.json', import.meta.url))
const { initializeApp } = require('firebase-admin/app')
const { FieldValue, getFirestore } = require('firebase-admin/firestore')
initializeApp({ projectId: 'demo-smartinc' })
const db = getFirestore()

const found = await db.collection('connectionRequests').where('smeUid', '==', 'qtx-ronald').where('targetId', '==', 'qtx-consultant-chiedza').get()
if (found.empty) {
    console.error('No request from Ronald to Chiedza yet: record r-find first.')
    process.exit(1)
}
const request = found.docs.sort((a, b) => (b.createTime?.toMillis() ?? 0) - (a.createTime?.toMillis() ?? 0))[0]
const at = new Date().toISOString()
const text = 'Hi Ronald. Three sessions: we cost every installation, build one quote template, and price your commercial jobs properly.'
const item = (title, dueDate, deliveryMode) => ({ title, areaOfSupport: 'Financial Management', sessions: 1, deliveryMode, dueDate, price: 80 })
await request.ref.update({
    plan: {
        items: [
            item('Cost every installation', '2027-01-15', 'hybrid'),
            item('One quote template for home and commercial jobs', '2027-01-22', 'hybrid'),
            item('Price commercial installs', '2027-01-29', 'in_person'),
        ],
        currency: 'USD', total: 240, message: text, sentAt: at, version: 1,
    },
    status: 'proposed',
    messages: FieldValue.arrayUnion({ id: `${Date.now()}-plan`, from: 'consultant', uid: 'qtx-consultant-chiedza', name: 'Chiedza Moyo', text, at }),
    consultantRespondedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
})
console.log(`Chiedza's plan sent on request ${request.id}`)
