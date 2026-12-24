const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

const source = fs.readFileSync(path.join(__dirname, '../src/workingTime.ts'), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const mod = { exports: {} }
new Function('module', 'exports', 'require', compiled)(mod, mod.exports, require)
const { workingStatus, isWorkingDay, publicHolidayOn, calendarFrom, PLATFORM_CALENDAR } = mod.exports

// South Africa is UTC+2 all year.
const sa = (date, time) => new Date(`${date}T${time}:00+02:00`)
const weekdays = (start, end) => [1, 2, 3, 4, 5].map((dayOfWeek) => ({ dayOfWeek, startTime: start, endTime: end }))

test('public holidays, including Easter and a Sunday holiday observed on Monday', () => {
  assert.equal(publicHolidayOn('2026-12-25'), 'Christmas Day')
  assert.equal(publicHolidayOn('2026-04-03'), 'Good Friday')
  assert.equal(publicHolidayOn('2026-04-06'), 'Family Day')
  assert.equal(publicHolidayOn('2026-08-10'), "National Women's Day (observed)")
  assert.equal(publicHolidayOn('2026-12-24'), null)
})

test('a company with no hours set works Monday to Friday from 07:00', () => {
  assert.equal(workingStatus(PLATFORM_CALENDAR, sa('2026-12-23', '07:00')).open, true)
  assert.equal(workingStatus(PLATFORM_CALENDAR, sa('2026-12-23', '06:00')).reason, 'before_opening')
  assert.equal(workingStatus(PLATFORM_CALENDAR, sa('2026-12-19', '09:00')).reason, 'closed_day')
})

test('closed on public holidays unless the company works them', () => {
  const closed = workingStatus(PLATFORM_CALENDAR, sa('2026-12-25', '09:00'))
  assert.deepEqual([closed.open, closed.reason, closed.detail], [false, 'public_holiday', 'Christmas Day'])
  const works = calendarFrom({ worksPublicHolidays: true })
  assert.equal(workingStatus(works, sa('2026-12-25', '09:00')).open, true)
})

test('operating hours set the opening time and the working days', () => {
  const calendar = calendarFrom({ operatingHours: [...weekdays('08:30', '16:30'), { dayOfWeek: 6, startTime: '09:00', endTime: '12:00' }] })
  assert.equal(workingStatus(calendar, sa('2026-12-23', '08:00')).reason, 'before_opening')
  assert.equal(workingStatus(calendar, sa('2026-12-23', '09:00')).open, true)
  assert.equal(workingStatus(calendar, sa('2026-12-23', '17:00')).reason, 'after_closing')
  assert.equal(workingStatus(calendar, sa('2026-12-19', '10:00')).open, true)
  assert.equal(workingStatus(calendar, sa('2026-12-20', '10:00')).reason, 'closed_day')
  assert.equal(isWorkingDay(calendar, sa('2026-12-23', '20:00')), true)
})

test('closed periods, such as a year-end shutdown, are inclusive', () => {
  const calendar = calendarFrom({ closedPeriods: [{ from: '2026-12-21', to: '2027-01-08', label: 'Year-end shutdown' }, { from: 'bad', to: '2027-01-01' }] })
  assert.equal(calendar.closedPeriods.length, 1)
  const status = workingStatus(calendar, sa('2026-12-21', '09:00'))
  assert.deepEqual([status.open, status.reason, status.detail], [false, 'closed_period', 'Year-end shutdown'])
  assert.equal(workingStatus(calendar, sa('2027-01-08', '09:00')).open, false)
  assert.equal(workingStatus(calendar, sa('2027-01-11', '09:00')).open, true)
  assert.equal(isWorkingDay(calendar, sa('2026-12-24', '09:00')), false)
})

test('the South African date is used, not UTC', () => {
  // 23:30 UTC on Thursday 24 December is already Christmas Day in South Africa.
  assert.equal(workingStatus(PLATFORM_CALENDAR, new Date('2026-12-24T23:30:00Z')).reason, 'public_holiday')
})
