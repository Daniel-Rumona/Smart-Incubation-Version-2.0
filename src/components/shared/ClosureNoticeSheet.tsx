import { useEffect, useState } from 'react'
import { App, Button, Checkbox, Input, Skeleton, Tag, Typography } from 'antd'
import { CalendarOutlined, MailOutlined, SendOutlined, UndoOutlined, WhatsAppOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import ResponsiveModal from '@/components/shared/ResponsiveModal'
import { useLanguage } from '@/providers/LanguageProvider'
import { previewClosureNotice, sendClosureNotice, type ClosureNoticePreview, type ClosureNoticeRecord } from '@/services/companyWorkSettingsService'
import { draftClosureNotice, type Closure } from '@/utils/closureNotice'
import '@/styles/closure-notice.css'

const rangeLabel = (from: string, to: string) =>
    from === to ? dayjs(from).format('ddd D MMM') : `${dayjs(from).format('ddd D MMM')} to ${dayjs(to).format('ddd D MMM')}`

/**
 * Telling clients (the company's SMEs) that the company is closed. Opens with a suggested message built from the
 * reason, the dates and any public holidays in them; staff edit it, see who it reaches and how, and send it.
 */
export const ClosureNoticeSheet = ({ closure, sentBefore, onClose }: { closure: Closure | null; sentBefore?: ClosureNoticeRecord; onClose: () => void }) => {
    const { t } = useLanguage()
    const open = closure !== null
    return (
        <ResponsiveModal open={open} onClose={onClose} title={t('Let your clients know')} width={560} centered className="admin-modal closure-notice-sheet" footer={null} destroyOnHidden>
            {closure && <ClosureNoticeForm key={`${closure.from}_${closure.to}`} closure={closure} sentBefore={sentBefore} onClose={onClose} />}
        </ResponsiveModal>
    )
}

const ClosureNoticeForm = ({ closure, sentBefore, onClose }: { closure: Closure; sentBefore?: ClosureNoticeRecord; onClose: () => void }) => {
    const { t } = useLanguage()
    const { message: toast } = App.useApp()
    const [preview, setPreview] = useState<ClosureNoticePreview | null>(null)
    const [previewError, setPreviewError] = useState(false)
    const [draft, setDraft] = useState<{ title: string; message: string } | null>(null)
    const [edited, setEdited] = useState(false)
    const [channels, setChannels] = useState({ email: true, whatsapp: true })
    const [sending, setSending] = useState(false)

    // Who it reaches, and the company's name for the draft. The form is keyed by the dates, so this runs once.
    useEffect(() => {
        let live = true
        previewClosureNotice(closure.from, closure.to)
            .then((result) => {
                if (!live) return
                setPreview(result)
                setDraft((current) => current ?? draftClosureNotice(closure, result.companyName))
            })
            .catch(() => {
                if (!live) return
                setPreviewError(true)
                setDraft((current) => current ?? draftClosureNotice(closure, ''))
            })
        return () => { live = false }
    }, [closure])

    const suggestion = () => draftClosureNotice(closure, preview?.companyName || '')
    const update = (patch: Partial<{ title: string; message: string }>) => {
        setDraft((current) => ({ ...(current ?? suggestion()), ...patch }))
        setEdited(true)
    }

    const send = async () => {
        if (!draft) return
        try {
            setSending(true)
            const result = await sendClosureNotice({ from: closure.from, to: closure.to, title: draft.title.trim(), message: draft.message.trim(), channels })
            const parts = [
                t('{count} in the app', undefined, { count: result.sent.inApp }),
                ...(channels.email ? [t('{count} by email', undefined, { count: result.sent.email })] : []),
                ...(channels.whatsapp && result.whatsapp ? [t('{count} on WhatsApp', undefined, { count: result.sent.whatsapp })] : []),
            ]
            toast.success(t('Clients told: {parts}.', undefined, { parts: parts.join(', ') }))
            if (result.sent.failed) toast.warning(t('{count} messages could not be sent.', undefined, { count: result.sent.failed }))
            onClose()
        } catch (error) {
            toast.error(error instanceof Error && error.message ? error.message : t('The notice could not be sent.'))
        } finally {
            setSending(false)
        }
    }

    const recipients = preview?.recipients ?? 0
    const ready = Boolean(draft && draft.title.trim() && draft.message.trim())
    const greeting = t('Hi [first name],')

    return (
        <div className="closure-notice">
            <div className="closure-notice-head">
                <span className="closure-notice-icon" aria-hidden><CalendarOutlined /></span>
                <div>
                    <Typography.Text strong className="closure-notice-when">
                        {t('Closed {range}', undefined, { range: rangeLabel(closure.from, closure.to) })}
                        {closure.backOn && ` · ${t('back {date}', undefined, { date: dayjs(closure.backOn).format('ddd D MMM') })}`}
                    </Typography.Text>
                    {(closure.reason || closure.holidays.length > 0) && (
                        <div className="closure-notice-tags">
                            {closure.reason && <Tag>{closure.reason}</Tag>}
                            {closure.holidays.map((name) => <Tag key={name} color="purple">{t(name)}</Tag>)}
                        </div>
                    )}
                </div>
            </div>

            {sentBefore && (
                <Typography.Paragraph className="closure-notice-sent">
                    {t('{name} already told {count} clients on {date}. Sending again messages them again.', undefined, {
                        name: sentBefore.byName,
                        count: sentBefore.recipients,
                        date: dayjs(sentBefore.sentAt).format('D MMM, HH:mm'),
                    })}
                </Typography.Paragraph>
            )}

            <section className="closure-notice-reach">
                {preview ? (
                    <>
                        <strong>{recipients === 1 ? t('Goes to 1 client') : t('Goes to {count} clients', undefined, { count: recipients })}</strong>
                        <Typography.Text type="secondary">{t('Everyone gets it in the app. Choose how else to reach them:')}</Typography.Text>
                        <div className="closure-notice-channels">
                            <Checkbox checked={channels.email} disabled={!preview.email} onChange={(event) => setChannels((current) => ({ ...current, email: event.target.checked }))}>
                                <MailOutlined /> {t('Email')} <span className="closure-notice-count">{preview.email}</span>
                            </Checkbox>
                            <Checkbox checked={channels.whatsapp && preview.whatsapp > 0} disabled={!preview.whatsapp} onChange={(event) => setChannels((current) => ({ ...current, whatsapp: event.target.checked }))}>
                                <WhatsAppOutlined /> {t('WhatsApp')} <span className="closure-notice-count">{preview.whatsapp}</span>
                            </Checkbox>
                        </div>
                        {!preview.whatsappInPlan && <Typography.Text type="secondary" className="closure-notice-hint">{t('WhatsApp messages are not part of your plan.')}</Typography.Text>}
                        {preview.whatsappInPlan && preview.whatsapp < recipients && <Typography.Text type="secondary" className="closure-notice-hint">{t('Only clients who agreed to WhatsApp messages get one.')}</Typography.Text>}
                    </>
                ) : previewError ? (
                    <Typography.Text type="secondary">{t("We couldn't count your clients just now. You can still send the notice.")}</Typography.Text>
                ) : <Skeleton active title={false} paragraph={{ rows: 2 }} />}
            </section>

            {draft ? (
                <section className="closure-notice-draft">
                    <div className="closure-notice-draft-head">
                        <strong>{t('Draft')}</strong>
                        {edited && <Button type="link" size="small" icon={<UndoOutlined />} onClick={() => { setDraft(suggestion()); setEdited(false) }}>{t('Use suggested wording')}</Button>}
                    </div>
                    <Input value={draft.title} maxLength={120} onChange={(event) => update({ title: event.target.value })} placeholder={t('Subject')} aria-label={t('Subject')} />
                    <Input.TextArea value={draft.message} maxLength={1500} autoSize={{ minRows: 5, maxRows: 12 }} onChange={(event) => update({ message: event.target.value })} aria-label={t('Message')} />

                    <div className="closure-notice-preview" aria-label={t('Preview')}>
                        <span className="closure-notice-preview-label">{t('What clients see')}</span>
                        <strong>{draft.title || t('Subject')}</strong>
                        <p>{greeting}</p>
                        {draft.message.split(/\n{2,}/).filter((part) => part.trim()).map((part, index) => <p key={index}>{part}</p>)}
                        <p className="closure-notice-preview-sign">{t('Kind regards,')}<br />{preview?.companyName || t('Your company')}</p>
                    </div>
                </section>
            ) : <Skeleton active paragraph={{ rows: 6 }} />}

            <div className="closure-notice-footer">
                <Button onClick={onClose}>{t('Not now')}</Button>
                <Button type="primary" icon={<SendOutlined />} loading={sending} disabled={!ready || (preview !== null && recipients === 0)} onClick={() => void send()}>
                    {preview ? (recipients === 1 ? t('Send to 1 client') : t('Send to {count} clients', undefined, { count: recipients })) : t('Send')}
                </Button>
            </div>
        </div>
    )
}

export default ClosureNoticeSheet
