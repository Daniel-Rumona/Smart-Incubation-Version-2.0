import { Button, DatePicker, Input, Switch, Typography } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useLanguage } from '@/providers/LanguageProvider'
import { getUpcomingSouthAfricanHoliday } from '@/utils/holidays'
import type { ClosedPeriod } from '@/services/companyWorkSettingsService'
import '@/styles/week-hours.css'

const DATE = 'YYYY-MM-DD'

/**
 * The days a company isn't working, besides its weekly days off: public holidays (unless it works them) and closed
 * periods such as a year-end shutdown. Automatic digests, reminders and check-backs wait until it's working again.
 */
export const CompanyClosuresEditor = ({ worksPublicHolidays, closedPeriods, onChange, disabled }: {
    worksPublicHolidays: boolean
    closedPeriods: ClosedPeriod[]
    onChange: (next: { worksPublicHolidays?: boolean; closedPeriods?: ClosedPeriod[] }) => void
    disabled?: boolean
}) => {
    const { t } = useLanguage()
    const next = getUpcomingSouthAfricanHoliday(new Date(), 60)
    const setPeriod = (index: number, patch: Partial<ClosedPeriod>) =>
        onChange({ closedPeriods: closedPeriods.map((period, at) => (at === index ? { ...period, ...patch } : period)) })
    const addPeriod = () => {
        const start = dayjs().add(1, 'day')
        onChange({ closedPeriods: [...closedPeriods, { from: start.format(DATE), to: start.add(6, 'day').format(DATE), label: '' }] })
    }

    return (
        <div className="company-closures">
            <section className="company-closures-block">
                <div className="company-closures-row">
                    <span>
                        <strong>{t('We work on public holidays')}</strong>
                        <Typography.Text type="secondary" className="company-closures-hint">
                            {worksPublicHolidays
                                ? t('Reminders and digests go out on public holidays as on any working day.')
                                : t('No reminders, digests or WhatsApp messages go out on South African public holidays.')}
                            {next && !worksPublicHolidays && ` ${t('Next: {name}, {date}.', undefined, { name: t(next.holiday.name), date: dayjs(next.isObservedDay && next.holiday.observedDate ? next.holiday.observedDate : next.holiday.date).format('ddd D MMM') })}`}
                        </Typography.Text>
                    </span>
                    <Switch checked={worksPublicHolidays} disabled={disabled} onChange={(value) => onChange({ worksPublicHolidays: value })} aria-label={t('We work on public holidays')} />
                </div>
            </section>

            <section className="company-closures-block">
                <strong>{t('Closed periods')}</strong>
                <Typography.Text type="secondary" className="company-closures-hint">{t('Days you are closed, such as a year-end shutdown. Nothing automatic goes out until you are back.')}</Typography.Text>
                {closedPeriods.map((period, index) => (
                    <div key={index} className="company-closures-period">
                        <DatePicker.RangePicker
                            value={[dayjs(period.from), dayjs(period.to)]}
                            format="D MMM YYYY"
                            allowClear={false}
                            disabled={disabled}
                            inputReadOnly
                            onChange={(range) => { if (range?.[0] && range?.[1]) setPeriod(index, { from: range[0].format(DATE), to: range[1].format(DATE) }) }}
                            aria-label={t('Closed from and to')}
                        />
                        <Input
                            value={period.label || ''}
                            placeholder={t('Reason (optional)')}
                            maxLength={60}
                            disabled={disabled}
                            onChange={(event) => setPeriod(index, { label: event.target.value })}
                        />
                        <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            disabled={disabled}
                            onClick={() => onChange({ closedPeriods: closedPeriods.filter((_, at) => at !== index) })}
                            aria-label={t('Remove closed period')}
                        />
                    </div>
                ))}
                <Button icon={<PlusOutlined />} disabled={disabled} onClick={addPeriod} className="company-closures-add">{t('Add closed period')}</Button>
            </section>
        </div>
    )
}

export default CompanyClosuresEditor
