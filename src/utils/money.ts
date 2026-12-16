import { CURRENCIES, isCurrencyCode, type CurrencyCode } from '@/config/region'

/**
 * Money as people read it, in the incubator's currency, with the locale set explicitly (never the browser's):
 *   ZAR: R 12 500 (en-ZA, unchanged from before the currency setting)
 *   USD: US$12,500
 *   ZWG: ZiG 12,500 (written by hand: not every browser knows the new code)
 * Components use `useMoney()` (src/hooks/useMoney.ts), which follows the signed-in user's company. Code outside
 * React (services, report builders) can call `formatMoney(amount)` without a currency: it uses the company's
 * currency once SystemSettingsProvider has loaded it, and rand before that.
 */

export type MoneyOptions = {
    /** Defaults to the signed-in company's currency. Other ISO codes (a consultant's rate in EUR) also work. */
    currency?: string
    /** Short form (R 13M, US$12.5M); 'auto' switches to it from a million. */
    compact?: boolean | 'auto'
    /** Most decimals shown; whole amounts by default. */
    decimals?: number
}

let activeCurrency: CurrencyCode = 'ZAR'

/** Set by SystemSettingsProvider whenever the signed-in company's settings load. */
export const setActiveCurrency = (currency: CurrencyCode) => {
    activeCurrency = currency
}

export const getActiveCurrency = () => activeCurrency

const numberLocale = (currency: string) => (currency === 'ZAR' ? 'en-ZA' : 'en-US')

/**
 * What goes before a figure. `spaced` keeps the rand's existing "R 12 500" where a page showed it that way
 * ("R12k" otherwise); US$ is always tight and ZiG always spaced.
 */
export const currencyPrefix = (currency: string, spaced = false) => {
    if (currency === 'ZAR') return spaced ? 'R ' : 'R'
    if (currency === 'USD') return 'US$'
    if (currency === 'ZWG') return 'ZiG '
    return `${currency} `
}

/** How labels name the currency: "Budget (USD)", "Turnover (ZiG)". */
export const currencyCodeLabel = (currency: string) => (isCurrencyCode(currency) ? CURRENCIES[currency].code : currency)

/** The figure alone, grouped the way the currency's readers expect (12 500 for rand, 12,500 otherwise). */
export const formatAmount = (amount: number, currency: string = activeCurrency, decimals = 0) =>
    new Intl.NumberFormat(numberLocale(currency), { maximumFractionDigits: decimals }).format(Number.isFinite(amount) ? amount : 0)

export const formatMoney = (amount: number, options: MoneyOptions = {}) => {
    const currency = (options.currency || activeCurrency).toUpperCase()
    const value = Number.isFinite(amount) ? amount : 0
    const compact = options.compact === 'auto' ? Math.abs(value) >= 1_000_000 : Boolean(options.compact)
    const decimals = options.decimals ?? 0
    if (currency === 'ZAR') {
        return new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: decimals, notation: compact ? 'compact' : 'standard' }).format(value)
    }
    if (currency === 'USD' || currency === 'ZWG') {
        const figure = new Intl.NumberFormat('en-US', {
            maximumFractionDigits: compact ? Math.max(decimals, 1) : decimals,
            notation: compact ? 'compact' : 'standard',
        }).format(Math.abs(value))
        return `${value < 0 ? '-' : ''}${currencyPrefix(currency)}${figure}`
    }
    try {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: decimals, notation: compact ? 'compact' : 'standard' }).format(value)
    } catch {
        return `${currency} ${formatAmount(value, currency, decimals)}`
    }
}

/** Headline tiles: R50.7m, US$850k, ZiG 1.2m; under a thousand (and below zero) the full amount. */
export const formatShortMoney = (amount: number, currency: string = activeCurrency) => {
    const value = Number.isFinite(amount) ? amount : 0
    const prefix = currencyPrefix(currency)
    if (value >= 1_000_000) return `${prefix}${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}m`
    if (value >= 1_000) return `${prefix}${Math.round(value / 1_000)}k`
    return formatMoney(value, { currency, compact: 'auto' })
}

export type MoneyFormatter = ((amount: number, options?: Omit<MoneyOptions, 'currency'>) => string) & {
    currency: CurrencyCode
    /** ZAR, USD or ZiG, for column titles: "Budget (USD)". */
    code: string
    /** In a sentence: "in rand", "in US dollars". (Not `name`: a function's name can't be reassigned.) */
    noun: string
    /** Before a figure written tight: R12k, US$12k, ZiG 12k. Also InputNumber prefixes. */
    prefix: string
    /** Where pages showed "R 12 500" with a space (chart tooltips): R , US$, ZiG . */
    spacedPrefix: string
    /** The figure alone, grouped for the currency. */
    amount: (value: number, decimals?: number) => string
    /** Headline tiles: R50.7m, US$850k. */
    short: (value: number) => string
    /** The full amount, switching to the short form from a million: R 950 000, R 2M, US$2.4M. */
    compact: (value: number) => string
}

/** A formatter bound to one currency (useMoney builds one for the signed-in company). */
export const moneyFormatter = (currency: CurrencyCode): MoneyFormatter => Object.assign(
    (amount: number, options?: Omit<MoneyOptions, 'currency'>) => formatMoney(amount, { ...options, currency }),
    {
        currency,
        code: currencyCodeLabel(currency),
        noun: CURRENCIES[currency].name,
        prefix: currencyPrefix(currency),
        spacedPrefix: currencyPrefix(currency, true),
        amount: (value: number, decimals = 0) => formatAmount(value, currency, decimals),
        short: (value: number) => formatShortMoney(value, currency),
        compact: (value: number) => formatMoney(value, { currency, compact: 'auto' }),
    },
)
