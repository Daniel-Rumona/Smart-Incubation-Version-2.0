import type { Firestore } from 'firebase-admin/firestore'

/*
 * When a company is working, so automatic messages (digests, reminders, check-backs on email, WhatsApp and the bell)
 * only go out on its working days, once it has opened. Read from companyWorkSettings/{companyCode}, which the Staff
 * page edits (src/services/companyWorkSettingsService.ts):
 *   - operatingHours: one window per working day. None set means Monday to Friday, from 07:00.
 *   - worksPublicHolidays: true when the company works on South African public holidays. Off unless turned on.
 *   - closedPeriods: dates the company is closed, such as a year-end shutdown ({ from, to } as YYYY-MM-DD, inclusive).
 * Times are South African. The holiday rules are mirrored in the web app (src/utils/holidays.ts).
 */

export const COMPANY_TIME_ZONE = 'Africa/Johannesburg'

export type WorkWindow = { dayOfWeek: number, startTime: string, endTime: string }
export type ClosedPeriod = { from: string, to: string, label?: string }
export type CompanyCalendar = { operatingHours: WorkWindow[], worksPublicHolidays: boolean, closedPeriods: ClosedPeriod[] }

export type ClosedReason = 'public_holiday' | 'closed_period' | 'closed_day' | 'before_opening' | 'after_closing'
export type WorkingStatus = { open: true, date: string } | { open: false, date: string, reason: ClosedReason, detail?: string }

const pad = (value: number) => String(value).padStart(2, '0')
const iso = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`
const DAY_MS = 86_400_000

/** The date, weekday and minutes past midnight in South Africa. */
export const localTime = (at: Date) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: COMPANY_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(at).map(part => [part.type, part.value]))
  const date = `${parts.year}-${parts.month}-${parts.day}`
  return { date, dayOfWeek: new Date(`${date}T00:00:00Z`).getUTCDay(), minutes: Number(parts.hour) * 60 + Number(parts.minute) }
}

const easterSunday = (year: number) => {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  return Date.UTC(year, month - 1, ((h + l - 7 * m + 114) % 31) + 1)
}

const isoOf = (time: number) => new Date(time).toISOString().slice(0, 10)

/** South African public holidays for a year, keyed by date, including the Monday after a Sunday holiday. */
export const southAfricanHolidays = (year: number) => {
  const days = new Map<string, string>()
  const fixed: Array<[number, number, string]> = [
    [1, 1, "New Year's Day"], [3, 21, 'Human Rights Day'], [4, 27, 'Freedom Day'], [5, 1, "Workers' Day"], [6, 16, 'Youth Day'],
    [8, 9, "National Women's Day"], [9, 24, 'Heritage Day'], [12, 16, 'Day of Reconciliation'], [12, 25, 'Christmas Day'], [12, 26, 'Day of Goodwill'],
  ]
  fixed.forEach(([month, day, name]) => {
    days.set(iso(year, month, day), name)
    const time = Date.UTC(year, month - 1, day)
    if (new Date(time).getUTCDay() === 0) days.set(isoOf(time + DAY_MS), `${name} (observed)`)
  })
  const easter = easterSunday(year)
  days.set(isoOf(easter - 2 * DAY_MS), 'Good Friday')
  days.set(isoOf(easter + DAY_MS), 'Family Day')
  return days
}

/** The public holiday on a YYYY-MM-DD date, or null. */
export const publicHolidayOn = (date: string) => southAfricanHolidays(Number(date.slice(0, 4))).get(date) || null

const toMinutes = (time: string) => {
  const [hours, minutes] = String(time || '').split(':').map(Number)
  return (hours || 0) * 60 + (minutes || 0)
}

const isDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

export const calendarFrom = (data: Record<string, unknown> | undefined): CompanyCalendar => ({
  operatingHours: Array.isArray(data?.operatingHours) ? (data!.operatingHours as WorkWindow[]).filter(window => Number.isInteger(window?.dayOfWeek)) : [],
  worksPublicHolidays: data?.worksPublicHolidays === true,
  closedPeriods: Array.isArray(data?.closedPeriods)
    ? (data!.closedPeriods as ClosedPeriod[]).filter(period => isDate(period?.from) && isDate(period?.to))
    : [],
})

/**
 * Whether the company is working at a moment. Closed on public holidays (unless it works them), during a closed
 * period, on days without hours, and before it opens or after it closes on a working day.
 */
export const workingStatus = (calendar: CompanyCalendar, at: Date): WorkingStatus => {
  const { date, dayOfWeek, minutes } = localTime(at)
  const holiday = publicHolidayOn(date)
  if (holiday && !calendar.worksPublicHolidays) return { open: false, date, reason: 'public_holiday', detail: holiday }
  const period = calendar.closedPeriods.find(item => item.from <= date && date <= item.to)
  if (period) return { open: false, date, reason: 'closed_period', detail: period.label || `${period.from} to ${period.to}` }

  const windows = calendar.operatingHours.length
    ? calendar.operatingHours.filter(window => window.dayOfWeek === dayOfWeek)
    : dayOfWeek >= 1 && dayOfWeek <= 5 ? [{ dayOfWeek, startTime: '07:00', endTime: '23:59' }] : []
  if (!windows.length) return { open: false, date, reason: 'closed_day' }
  const opens = Math.min(...windows.map(window => toMinutes(window.startTime)))
  const closes = Math.max(...windows.map(window => toMinutes(window.endTime)))
  if (minutes < opens) return { open: false, date, reason: 'before_opening' }
  if (minutes >= closes) return { open: false, date, reason: 'after_closing' }
  return { open: true, date }
}

/** Whether the company works on that day at all (the hour doesn't matter): for mail queued during the day. */
export const isWorkingDay = (calendar: CompanyCalendar, at: Date) => {
  const status = workingStatus(calendar, at)
  return status.open || status.reason === 'before_opening' || status.reason === 'after_closing'
}

/** The platform's own calendar, for messages that belong to no company: Monday to Friday, closed on public holidays. */
export const PLATFORM_CALENDAR: CompanyCalendar = { operatingHours: [], worksPublicHolidays: false, closedPeriods: [] }

/** Reads each company's calendar once per run. A company that can't be read uses the platform calendar. */
export const calendarReader = (db: Firestore) => {
  const cache = new Map<string, Promise<CompanyCalendar>>()
  return (companyCode: string | null | undefined) => {
    const code = String(companyCode || '').trim()
    if (!code) return Promise.resolve(PLATFORM_CALENDAR)
    if (!cache.has(code)) {
      cache.set(code, db.collection('companyWorkSettings').doc(code).get()
        .then(snapshot => calendarFrom(snapshot.data()))
        .catch(() => PLATFORM_CALENDAR))
    }
    return cache.get(code)!
  }
}
