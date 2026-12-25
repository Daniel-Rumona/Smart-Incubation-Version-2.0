import dayjs, { type Dayjs } from 'dayjs'
import { getSouthAfricanHolidays, getUpcomingSouthAfricanHoliday } from '@/utils/holidays'
import type { CompanyCalendar } from '@/services/companyWorkSettingsService'

/*
 * Suggesting what to tell clients when the company is closed. Mirrors functions/src/workingTime.ts: no hours set
 * means Monday to Friday; public holidays are days off unless the company works them; closed periods are days off.
 */

const DATE = 'YYYY-MM-DD'

const holidayNames = (date: string) => {
    const year = Number(date.slice(0, 4))
    const names: string[] = []
    getSouthAfricanHolidays(year).forEach((holiday) => {
        if (holiday.date === date) names.push(holiday.name)
        if (holiday.observedDate === date) names.push(holiday.name)
    })
    return names
}

/** Whether the company works on a date, by its days, public holidays and closed periods. */
export const isWorkingDate = (calendar: CompanyCalendar, date: string) => {
    if (!calendar.worksPublicHolidays && holidayNames(date).length) return false
    if (calendar.closedPeriods.some((period) => period.from <= date && date <= period.to)) return false
    const weekday = dayjs(date).day()
    return calendar.operatingHours.length ? calendar.operatingHours.some((window) => window.dayOfWeek === weekday) : weekday >= 1 && weekday <= 5
}

const step = (calendar: CompanyCalendar, from: Dayjs, direction: 1 | -1) => {
    let day = from
    for (let guard = 0; guard < 120; guard += 1) {
        day = day.add(direction, 'day')
        if (isWorkingDate(calendar, day.format(DATE))) return day
    }
    return null
}

/** Public holidays falling in a range, in order, each named once. */
export const holidaysBetween = (from: string, to: string) => {
    const names: string[] = []
    for (let day = dayjs(from); !day.isAfter(dayjs(to)); day = day.add(1, 'day')) {
        holidayNames(day.format(DATE)).forEach((name) => { if (!names.includes(name)) names.push(name) })
    }
    return names
}

export type Closure = { from: string; to: string; reason?: string; holidays: string[]; backOn: string | null; lastDayBefore: string | null }

export const describeClosure = (calendar: CompanyCalendar, from: string, to: string, reason?: string): Closure => {
    const backOn = step(calendar, dayjs(to), 1)?.format(DATE) ?? null
    return {
        from,
        to,
        reason: reason?.trim() || undefined,
        // Holidays up to the day before they're back: a shutdown to 31 December, back on 4 January, takes in New Year's Day.
        holidays: holidaysBetween(from, backOn ? dayjs(backOn).subtract(1, 'day').format(DATE) : to),
        backOn,
        lastDayBefore: step(calendar, dayjs(from), -1)?.format(DATE) ?? null,
    }
}

/**
 * The next public holiday the company is off for, as a closure running on through the days off that follow it
 * (Christmas on a Friday, then Day of Goodwill and the weekend, back on Monday). Null when it works holidays.
 */
export const upcomingHolidayClosure = (calendar: CompanyCalendar, withinDays = 14, now = new Date()): Closure | null => {
    if (calendar.worksPublicHolidays) return null
    const next = getUpcomingSouthAfricanHoliday(now, withinDays)
    if (!next) return null
    const start = next.isObservedDay && next.holiday.observedDate ? next.holiday.observedDate : next.holiday.date
    let end = dayjs(start)
    while (!isWorkingDate(calendar, end.add(1, 'day').format(DATE)) && end.diff(dayjs(start), 'day') < 14) end = end.add(1, 'day')
    return describeClosure(calendar, start, end.format(DATE))
}

const longDate = (date: string) => dayjs(date).format('dddd D MMMM')
const listOf = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)
const DETERMINERS = /^(our|the|a|an|my|its|their)\b/i
const forReason = (reason: string) => {
    const lowered = /^[A-Z][a-z]/.test(reason) ? reason[0].toLowerCase() + reason.slice(1) : reason
    return DETERMINERS.test(lowered) ? lowered : `our ${lowered}`
}

/** A suggested subject and message for telling clients about a closure. Staff edit it before sending. */
export const draftClosureNotice = (closure: Closure, companyName: string, today = dayjs()) => {
    const oneDay = closure.from === closure.to
    const range = oneDay ? `on ${longDate(closure.from)}` : `from ${longDate(closure.from)} to ${longDate(closure.to)}`
    const holidays = closure.holidays
    const why = closure.reason ? ` for ${forReason(closure.reason)}` : holidays.length && oneDay ? ` for ${listOf(holidays)}` : ''
    const including = holidays.length && !(oneDay && !closure.reason) ? `, which includes ${listOf(holidays)}` : ''

    const title = closure.reason
        ? `We're closed: ${closure.reason}`
        : holidays.length
            ? `Closed for ${listOf(holidays)}`
            : `We're closed ${oneDay ? dayjs(closure.from).format('D MMMM') : `${dayjs(closure.from).format('D MMM')} to ${dayjs(closure.to).format('D MMM')}`}`

    const back = closure.backOn ? ` We'll be back on ${longDate(closure.backOn)}.` : ''
    const before = closure.lastDayBefore && !dayjs(closure.lastDayBefore).isBefore(today, 'day')
        ? ` If you need anything from us before then, please get in touch by ${longDate(closure.lastDayBefore)}.`
        : ''
    const message = [
        `Please note that ${companyName || 'we'} will be closed ${range}${why}${including}.${back}`,
        `Reminders and check-ins from us will pause while we're away.${before}`,
    ].join('\n\n')
    return { title, message }
}
