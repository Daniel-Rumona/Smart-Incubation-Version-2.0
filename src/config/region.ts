/**
 * The country an incubator works in and the currency it reports money in. Both live on the company record
 * (`companies/{code}.country` and `.currency`, set on the Company settings page) and reach every page through
 * SystemSettingsProvider. Companies without them stay South African: country ZA, currency ZAR.
 */

export type CountryCode = 'ZA' | 'ZW'
/** ISO 4217 codes. Zimbabwe Gold is ZWG, written "ZiG". */
export type CurrencyCode = 'ZAR' | 'USD' | 'ZWG'

export const DEFAULT_COUNTRY: CountryCode = 'ZA'

type CountryInfo = {
    label: string
    /** What a new incubator in the country reports in: in Zimbabwe most business is done in US dollars. */
    defaultCurrency: CurrencyCode
    dialCode: string
    /** Example numbers for phone fields: with the country code, and as people write them locally. */
    phoneExample: string
    localPhoneExample: string
}

export const COUNTRIES: Record<CountryCode, CountryInfo> = {
    ZA: { label: 'South Africa', defaultCurrency: 'ZAR', dialCode: '+27', phoneExample: '+27 82 123 4567', localPhoneExample: '082 123 4567' },
    ZW: { label: 'Zimbabwe', defaultCurrency: 'USD', dialCode: '+263', phoneExample: '+263 77 123 4567', localPhoneExample: '077 123 4567' },
}

type CurrencyInfo = {
    /** Name and symbol, for the settings choice. */
    label: string
    /** How column titles and labels name it: "Budget (USD)", "Turnover (ZiG)". */
    code: string
    /** In a sentence: "the total, in rand". */
    name: string
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
    ZAR: { label: 'South African rand (R)', code: 'ZAR', name: 'rand' },
    USD: { label: 'US dollar (US$)', code: 'USD', name: 'US dollars' },
    ZWG: { label: 'Zimbabwe Gold (ZiG)', code: 'ZiG', name: 'ZiG' },
}

let activeCountry: CountryCode = DEFAULT_COUNTRY

/** Set by SystemSettingsProvider when the signed-in company's settings load, for rules that run outside React (readiness). */
export const setActiveCountry = (country: CountryCode) => {
    activeCountry = country
}

export const getActiveCountry = () => activeCountry

export const isCountryCode = (value: unknown): value is CountryCode => value === 'ZA' || value === 'ZW'
export const isCurrencyCode = (value: unknown): value is CurrencyCode => value === 'ZAR' || value === 'USD' || value === 'ZWG'

type RegionSettings = { country?: unknown, currency?: unknown } | null | undefined

/** The company's country; anything unset or unknown is South Africa, as every company was before the setting. */
export const resolveCountry = (settings: RegionSettings): CountryCode => (isCountryCode(settings?.country) ? settings.country : DEFAULT_COUNTRY)

/** The company's currency: the one it chose, else its country's usual one. */
export const resolveCurrency = (settings: RegionSettings): CurrencyCode => (
    isCurrencyCode(settings?.currency) ? settings.currency : COUNTRIES[resolveCountry(settings)].defaultCurrency
)

export const SOUTH_AFRICAN_PROVINCES = [
    'Eastern Cape',
    'Free State',
    'Gauteng',
    'KwaZulu-Natal',
    'Limpopo',
    'Mpumalanga',
    'Northern Cape',
    'North West',
    'Western Cape',
]

export const ZIMBABWEAN_PROVINCES = [
    'Bulawayo',
    'Harare',
    'Manicaland',
    'Mashonaland Central',
    'Mashonaland East',
    'Mashonaland West',
    'Masvingo',
    'Matabeleland North',
    'Matabeleland South',
    'Midlands',
]

export const provincesFor = (country: CountryCode) => (country === 'ZW' ? ZIMBABWEAN_PROVINCES : SOUTH_AFRICAN_PROVINCES)
