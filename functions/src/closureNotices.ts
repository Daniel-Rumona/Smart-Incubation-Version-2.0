import { FieldValue, type Firestore } from 'firebase-admin/firestore'
import { canReceiveWhatsAppAlerts } from './whatsappConsent.js'
import { companyHasFeature } from './entitlements.js'
import { smeUser, whatsappNumbers } from './smeCheckbacks.js'
import type { AlertParts } from './alertMessages.js'

/*
 * Telling a company's clients (its SMEs) that it is closed: a public holiday or a closed period set on the Staff
 * page (workingTime.ts). Staff write or adjust the message in the app (src/components/shared/ClosureNoticeSheet.tsx
 * suggests a draft); this sends it to every active SME of the company in the app, by email and on WhatsApp where the
 * SME has agreed to it and the company has WhatsApp. A preview call (dryRun) counts who each channel will reach.
 * Each send is remembered on companyWorkSettings/{companyCode}.closureNotices so the app shows that clients were told.
 */

const STAFF_ROLES = ['operations', 'projectadmin', 'projectmanager', 'systemadmin']
const MAX_TITLE = 120
const MAX_MESSAGE = 1500

export class ClosureNoticeError extends Error {
  constructor(public code: 'unauthenticated' | 'permission-denied' | 'invalid-argument', message: string) {
    super(message)
  }
}

export type ClosureNoticeDeps = {
  appUrl: string
  /** Whether an address can be emailed: valid, and not on the suppressed list (seed and test addresses never are). */
  canEmail: (email: string) => Promise<boolean>
  sendEmail: (to: string, template: { subject: string, text: string, html: string }) => Promise<'queued' | 'suppressed' | 'invalid'>
  sendWhatsApp: (phone: string, text: string, parts: AlertParts) => Promise<boolean>
}

export type ClosureNoticeResult = {
  dryRun: boolean
  companyName: string
  recipients: number
  email: number
  whatsapp: number
  whatsappInPlan: boolean
  sent?: { inApp: number, email: number, whatsapp: number, failed: number }
}

const text = (value: unknown) => String(value ?? '').trim()
const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
const isActive = (row: Record<string, unknown>) =>
  !row.participantDiscontinuedAt && !row.discontinuedAt && text(row.status).toLowerCase() !== 'inactive'

export const closureNoticeKey = (from: string, to: string) => `${from}_${to}`

export async function sendClosureNotice(db: Firestore, callerUid: string | undefined, input: Record<string, unknown>, deps: ClosureNoticeDeps): Promise<ClosureNoticeResult> {
  if (!callerUid) throw new ClosureNoticeError('unauthenticated', 'Sign in to message your clients.')
  const caller = (await db.collection('users').doc(callerUid).get()).data() || {}
  const companyCode = text(caller.companyCode)
  if (!STAFF_ROLES.includes(text(caller.role).toLowerCase()) || !companyCode) {
    throw new ClosureNoticeError('permission-denied', 'Only your company’s operations staff can message its clients.')
  }

  const from = text(input.from)
  const to = text(input.to)
  if (!isDate(from) || !isDate(to) || to < from) throw new ClosureNoticeError('invalid-argument', 'Choose the dates you are closed.')
  const dryRun = input.dryRun === true
  const title = text(input.title).slice(0, MAX_TITLE)
  const message = text(input.message).slice(0, MAX_MESSAGE)
  if (!dryRun && (!title || !message)) throw new ClosureNoticeError('invalid-argument', 'Write a subject and a message.')
  const channels = (input.channels || {}) as Record<string, unknown>
  const useEmail = channels.email !== false
  const useWhatsApp = channels.whatsapp !== false

  const company = (await db.collection('companies').doc(companyCode).get()).data() || {}
  const companyName = text(company.companyName || company.name || company.displayName) || companyCode
  const whatsappInPlan = await companyHasFeature(db, companyCode, 'whatsappComms')

  const participants = (await db.collection('participants').where('companyCode', '==', companyCode).get()).docs
    .filter(row => isActive(row.data()))
  // One message per business, with the email and WhatsApp number each will be reached on.
  const reach = await Promise.all(participants.map(async row => {
    const data = row.data()
    const user = await smeUser(db, row.id).catch(() => null)
    const address = text(data.email || user?.email).toLowerCase()
    const email = address && await deps.canEmail(address).catch(() => false) ? address : ''
    const numbers = user ? whatsappNumbers(user) : []
    const phone = whatsappInPlan && user && numbers.length && canReceiveWhatsAppAlerts(user) ? numbers[0] : ''
    const name = text(data.participantName || data.beneficiaryName || data.ownerName || user?.displayName || user?.name)
    return { id: row.id, userId: user?.id || null, email, phone, firstName: name.split(/\s+/)[0] || '' }
  }))

  const result: ClosureNoticeResult = {
    dryRun,
    companyName,
    recipients: reach.length,
    email: reach.filter(item => item.email).length,
    whatsapp: reach.filter(item => item.phone).length,
    whatsappInPlan,
  }
  if (dryRun) return result

  const key = closureNoticeKey(from, to)
  const sent = { inApp: 0, email: 0, whatsapp: 0, failed: 0 }
  const paragraphs = message.split(/\n{2,}/).map(part => part.trim()).filter(Boolean)
  const html = [
    `<div style="margin:0;padding:28px 14px;background:#f5f7fb;font-family:Arial,sans-serif;color:#111827;">`,
    `<div style="max-width:640px;margin:0 auto;border:1px solid #e5e7eb;border-radius:18px;background:#ffffff;overflow:hidden;">`,
    `<div style="padding:22px 26px;background:linear-gradient(135deg,#6d5dfb,#4f7df3);color:#ffffff;">`,
    `<div style="font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;opacity:.82;">${escapeHtml(companyName)}</div>`,
    `<h1 style="margin:8px 0 0;font-size:22px;line-height:1.25;">${escapeHtml(title)}</h1></div>`,
    `<div style="padding:26px;line-height:1.65;">{{greeting}}`,
    ...paragraphs.map(part => `<p>${escapeHtml(part).replace(/\n/g, '<br />')}</p>`),
    `<p style="margin-top:22px;">Kind regards,<br /><strong>${escapeHtml(companyName)}</strong></p></div></div></div>`,
  ].join('')

  for (const item of reach) {
    await db.collection('notifications').doc(`closure_${companyCode}_${key}_${item.id}`).set({
      companyCode,
      participantId: item.id,
      ...(item.userId ? { recipientUid: item.userId } : {}),
      type: 'company_closure',
      recipientRoles: ['incubatee'],
      title,
      message: { incubatee: `${title}: ${message}` },
      closedFrom: from,
      closedTo: to,
      createdAt: FieldValue.serverTimestamp(),
      readBy: {},
    })
    sent.inApp += 1

    const greeting = `Hi ${item.firstName || 'there'},`
    if (useEmail && item.email) {
      try {
        const status = await deps.sendEmail(item.email, {
          subject: title,
          text: [greeting, '', message, '', 'Kind regards,', companyName].join('\n'),
          html: html.replace('{{greeting}}', `<p>${escapeHtml(greeting)}</p>`),
        })
        if (status === 'queued') sent.email += 1
      } catch {
        sent.failed += 1
      }
    }
    if (useWhatsApp && item.phone) {
      try {
        const ok = await deps.sendWhatsApp(item.phone, `${greeting}\n\n*${title}*\n\n${message}\n\n${companyName}`, {
          firstName: item.firstName,
          headline: title,
          items: [{ title: message.split('\n')[0].slice(0, 300), sme: companyName, overdue: false, when: from === to ? from : `${from} to ${to}` }],
        })
        if (ok) sent.whatsapp += 1
        else sent.failed += 1
      } catch {
        sent.failed += 1
      }
    }
  }

  await db.collection('companyWorkSettings').doc(companyCode).set({
    companyCode,
    closureNotices: {
      [key]: {
        from, to, title,
        sentAt: new Date().toISOString(),
        byUid: callerUid,
        byName: text(caller.displayName || caller.name || caller.email) || 'Staff',
        recipients: reach.length,
        ...sent,
      },
    },
  }, { merge: true })

  return { ...result, sent }
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;')
}
