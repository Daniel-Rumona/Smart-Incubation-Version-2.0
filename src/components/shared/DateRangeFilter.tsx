import { Button, DatePicker, Dropdown, Grid, Modal, type MenuProps } from 'antd'
import { CalendarOutlined, CheckOutlined, DownOutlined } from '@ant-design/icons'
import { useState } from 'react'
import dayjs, { type Dayjs } from 'dayjs'
import { useLanguage } from '@/providers/LanguageProvider'

export type DateRange = [Dayjs, Dayjs]

type Preset = { key: string; label: string; range: () => DateRange }

const startOfQuarter = (date: Dayjs) => date.month(date.month() - (date.month() % 3)).startOf('month')

const DATE_RANGE_PRESETS: Preset[] = [
    { key: 'today', label: 'Today', range: () => [dayjs().startOf('day'), dayjs().endOf('day')] },
    { key: 'last7', label: 'Last 7 days', range: () => [dayjs().subtract(6, 'day').startOf('day'), dayjs().endOf('day')] },
    { key: 'last30', label: 'Last 30 days', range: () => [dayjs().subtract(29, 'day').startOf('day'), dayjs().endOf('day')] },
    { key: 'thisMonth', label: 'This month', range: () => [dayjs().startOf('month'), dayjs().endOf('month')] },
    { key: 'lastMonth', label: 'Last month', range: () => [dayjs().subtract(1, 'month').startOf('month'), dayjs().subtract(1, 'month').endOf('month')] },
    { key: 'thisQuarter', label: 'This quarter', range: () => [startOfQuarter(dayjs()), startOfQuarter(dayjs()).add(2, 'month').endOf('month')] },
    { key: 'ytd', label: 'Year to date', range: () => [dayjs().startOf('year'), dayjs().endOf('day')] },
    { key: 'last12', label: 'Last 12 months', range: () => [dayjs().subtract(11, 'month').startOf('month'), dayjs().endOf('month')] },
]

const CUSTOM_KEY = 'custom'
const ALL_KEY = 'all'

/** The preset a range was picked from, if its days still match one. */
const matchPreset = (value: DateRange) => DATE_RANGE_PRESETS.find((preset) => {
    const [start, end] = preset.range()
    return start.isSame(value[0], 'day') && end.isSame(value[1], 'day')
})

const formatRange = ([start, end]: DateRange) => start.isSame(end, 'year')
    ? `${start.format('D MMM')} – ${end.format('D MMM YYYY')}`
    : `${start.format('D MMM YYYY')} – ${end.format('D MMM YYYY')}`

type Props =
    | { value: DateRange; onChange: (range: DateRange) => void; allowAll?: false }
    /** With allowAll, an "All time" option clears the range (null). */
    | { value: DateRange | null; onChange: (range: DateRange | null) => void; allowAll: true }

/**
 * A compact date-range control for the topbar: a dropdown of quick ranges,
 * plus "Custom range…" which opens a modal with a full range picker.
 */
export const DateRangeFilter = ({ value, onChange, allowAll }: Props) => {
    const apply = onChange as (range: DateRange | null) => void
    const { t } = useLanguage()
    const isMobile = !Grid.useBreakpoint().md
    const [customOpen, setCustomOpen] = useState(false)
    const [draft, setDraft] = useState<DateRange | null>(null)

    const active = value ? matchPreset(value) : undefined
    const label = !value ? t('All time') : active ? t(active.label) : formatRange(value)

    const items: MenuProps['items'] = [
        ...(allowAll ? [{ key: ALL_KEY, label: t('All time'), extra: value ? undefined : <CheckOutlined /> }] : []),
        ...DATE_RANGE_PRESETS.map((preset) => ({
            key: preset.key,
            label: t(preset.label),
            extra: preset.key === active?.key ? <CheckOutlined /> : undefined,
        })),
        { type: 'divider' as const },
        { key: CUSTOM_KEY, label: t('Custom range…'), icon: <CalendarOutlined />, extra: value && !active ? <CheckOutlined /> : undefined },
    ]

    const onMenuClick: MenuProps['onClick'] = ({ key }) => {
        if (key === ALL_KEY) {
            apply(null)
            return
        }
        if (key === CUSTOM_KEY) {
            setDraft(value)
            setCustomOpen(true)
            return
        }
        const preset = DATE_RANGE_PRESETS.find((entry) => entry.key === key)
        if (preset) apply(preset.range())
    }

    const applyCustom = () => {
        if (!draft) return
        apply([draft[0].startOf('day'), draft[1].endOf('day')])
        setCustomOpen(false)
    }

    return (
        <>
            <Dropdown menu={{ items, onClick: onMenuClick, selectable: false }} trigger={['click']} placement="bottomRight">
                {isMobile ? (
                    <Button type="text" icon={<CalendarOutlined />} className="app-icon-btn" aria-label={t('Date range: {label}', undefined, { label })} title={label} />
                ) : (
                    <Button shape="round" className="app-date-range-btn" icon={<CalendarOutlined />} aria-label={t('Date range: {label}', undefined, { label })}>
                        <span>{label}</span>
                        <DownOutlined style={{ fontSize: 10 }} />
                    </Button>
                )}
            </Dropdown>

            <Modal
                title={t('Custom date range')}
                open={customOpen}
                onCancel={() => setCustomOpen(false)}
                onOk={applyCustom}
                okText={t('Apply')}
                okButtonProps={{ disabled: !draft }}
                destroyOnHidden
                width={isMobile ? undefined : 460}
            >
                <DatePicker.RangePicker
                    value={draft}
                    onChange={(next) => setDraft(next && next[0] && next[1] ? [next[0], next[1]] : null)}
                    allowClear={false}
                    style={{ width: '100%' }}
                    format="D MMM YYYY"
                />
            </Modal>
        </>
    )
}
