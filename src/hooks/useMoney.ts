import { useMemo } from 'react'
import { useSystemSettings } from '@/contexts/SystemSettingsContext'
import { COUNTRIES, resolveCountry, resolveCurrency } from '@/config/region'
import { moneyFormatter } from '@/utils/money'

/**
 * Money in the signed-in user's incubator currency (`companies/{code}.currency`, rand when unset):
 *   const money = useMoney()
 *   money(12500)                    // R 12 500 · US$12,500 · ZiG 12,500
 *   money(2_400_000, { compact: 'auto' })
 *   `${t('Budget')} (${money.code})`
 */
export const useMoney = () => {
    const { settings } = useSystemSettings()
    const currency = resolveCurrency(settings)
    return useMemo(() => moneyFormatter(currency), [currency])
}

/** The incubator's country (`companies/{code}.country`, South Africa when unset) and what forms need from it. */
export const useCountry = () => {
    const { settings } = useSystemSettings()
    const country = resolveCountry(settings)
    return useMemo(() => ({ country, isZimbabwe: country === 'ZW', ...COUNTRIES[country] }), [country])
}
