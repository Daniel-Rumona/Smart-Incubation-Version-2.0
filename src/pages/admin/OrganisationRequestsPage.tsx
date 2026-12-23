import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Alert, App, Avatar, Button, Card, Col, Empty, Grid, Input, Row, Segmented, Skeleton, Space, Table, Typography } from 'antd'
import {
  BankOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  CloseOutlined,
  FileTextOutlined,
  InboxOutlined,
  MailOutlined,
  MessageOutlined,
  PhoneOutlined,
  SearchOutlined,
  UserOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { collection, onSnapshot } from 'firebase/firestore'
import { getFirebaseDb } from '@/config/firebase'
import { useLanguage } from '@/providers/LanguageProvider'
import { decideOrganisationRequest, type OrganisationAccessRequest } from '@/services/organisationAccessService'
import DashboardPage from '@/components/shared/DashboardPage'
import ResponsiveModal from '@/components/shared/ResponsiveModal'
import { AdminKpiTile, AdminShareRing } from '@/components/admin/AdminKpiTile'
import '@/styles/user-management.css'
import '@/styles/organisation-requests.css'

dayjs.extend(relativeTime)

type Status = OrganisationAccessRequest['status']
type StatusFilter = Status | 'all'
const MOBILE_PAGE = 10

const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || '?'
const requestedAt = (row: OrganisationAccessRequest) => row.createdAt?.toDate()

function StatusPill({ status }: { status: Status }) {
  const { t } = useLanguage()
  return <span className={`org-request-pill is-${status}`}><i />{t(status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Pending')}</span>
}

function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="user-profile-detail">
      <span className="user-profile-detail-icon">{icon}</span>
      <span className="user-profile-detail-copy"><small>{label}</small><span>{children}</span></span>
    </li>
  )
}

export default function OrganisationRequestsPage() {
  const { t } = useLanguage()
  const { message, modal } = App.useApp()
  const isMobile = !Grid.useBreakpoint().md
  const [requests, setRequests] = useState<OrganisationAccessRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending')
  const [search, setSearch] = useState('')
  const [viewing, setViewing] = useState<OrganisationAccessRequest>()
  const [shown, setShown] = useState(MOBILE_PAGE)

  useEffect(() => onSnapshot(collection(getFirebaseDb(), 'organisationAccessRequests'), snapshot => {
    setRequests(snapshot.docs.map(row => ({ ...row.data(), uid: row.id } as OrganisationAccessRequest))
      .sort((a, b) => (requestedAt(b)?.getTime() || 0) - (requestedAt(a)?.getTime() || 0)))
    setLoading(false)
    setError('')
  }, () => { setError(t('Organisation requests could not be loaded.')); setLoading(false) }), [attempt, t])

  const counts = useMemo(() => ({
    pending: requests.filter(row => row.status === 'pending').length,
    approved: requests.filter(row => row.status === 'approved').length,
    rejected: requests.filter(row => row.status === 'rejected').length,
    all: requests.length,
  }), [requests])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return requests.filter(row => (statusFilter === 'all' || row.status === statusFilter)
      && (!term || [row.organisationName, row.contactName, row.email, row.phone].some(value => value?.toLowerCase().includes(term))))
  }, [requests, statusFilter, search])

  // Start the phone list from the top page again whenever the filter or search changes.
  const listKey = `${statusFilter}|${search}`
  const [shownFor, setShownFor] = useState(listKey)
  if (shownFor !== listKey) { setShownFor(listKey); setShown(MOBILE_PAGE) }

  // The sheet follows the live record, so a decision made elsewhere shows straight away.
  const viewed = viewing && (requests.find(row => row.uid === viewing.uid) ?? viewing)

  const review = (request: OrganisationAccessRequest, decision: 'approved' | 'rejected') => {
    let reason = ''
    modal.confirm({
      title: t(decision === 'approved' ? 'Approve organisation access?' : 'Reject organisation access?'),
      content: <Space orientation="vertical">
        <Typography.Text>{request.organisationName} — {request.contactName} ({request.email})</Typography.Text>
        <Typography.Paragraph>{t(decision === 'approved' ? 'This allows the applicant to become a Director and set up their organisation.' : 'The applicant will remain blocked from organisation setup.')}</Typography.Paragraph>
        <Input.TextArea placeholder={t('Reason or review note (visible to applicant)')} maxLength={2000} rows={3} onChange={event => { reason = event.target.value }} />
      </Space>,
      okText: t(decision === 'approved' ? 'Approve' : 'Reject'),
      okButtonProps: { danger: decision === 'rejected' },
      onOk: async () => {
        try {
          await decideOrganisationRequest(request.uid, decision, reason)
          message.success(t('Decision saved.'))
        } catch (err) {
          message.error(err instanceof Error ? err.message : t('The decision could not be saved.'))
          throw err
        }
      },
    })
  }

  const decisionButtons = (row: OrganisationAccessRequest) => (
    <>
      <Button danger icon={<CloseOutlined />} onClick={event => { event.stopPropagation(); review(row, 'rejected') }}>{t('Reject')}</Button>
      <Button type="primary" icon={<CheckOutlined />} onClick={event => { event.stopPropagation(); review(row, 'approved') }}>{t('Approve')}</Button>
    </>
  )

  const statusOptions = (['pending', 'approved', 'rejected', 'all'] as const).map(value => ({
    value,
    label: <span className="org-requests-seg">{t(value === 'all' ? 'All' : value === 'approved' ? 'Approved' : value === 'rejected' ? 'Rejected' : 'Pending')}<b>{counts[value]}</b></span>,
  }))

  const emptyText = search.trim()
    ? t('No requests match your search.')
    : statusFilter === 'pending' ? t('No requests are waiting for review.') : t('No requests yet.')

  const firstLoad = loading && !requests.length

  return (
    <DashboardPage className="admin-overview org-requests-page">
      <header className="org-requests-head">
        <Typography.Title level={2}>{t('Organisation requests')}</Typography.Title>
        <Typography.Paragraph type="secondary">{t('Review new incubation operators before they can create an organisation. Existing organisations retain their access.')}</Typography.Paragraph>
      </header>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}><AdminKpiTile onMobile compact loading={firstLoad} icon={<ClockCircleOutlined />} label={t('Awaiting review')} value={counts.pending} /></Col>
        <Col xs={24} sm={12} xl={6}><AdminKpiTile onMobile compact loading={firstLoad} icon={<CheckCircleOutlined />} label={t('Approved')} value={counts.approved} visual={<AdminShareRing size={44} value={counts.approved} total={counts.approved + counts.rejected} />} /></Col>
        <Col xs={24} sm={12} xl={6}><AdminKpiTile compact loading={firstLoad} icon={<CloseCircleOutlined />} label={t('Rejected')} value={counts.rejected} /></Col>
        <Col xs={24} sm={12} xl={6}><AdminKpiTile compact loading={firstLoad} icon={<InboxOutlined />} label={t('All requests')} value={counts.all} /></Col>
      </Row>

      {error && <Alert type="error" showIcon message={error} action={<Button onClick={() => setAttempt(value => value + 1)}>{t('Try again')}</Button>} />}

      <div className="org-requests-toolbar">
        <Segmented<StatusFilter> value={statusFilter} onChange={setStatusFilter} options={statusOptions} className="org-requests-status" />
        <Input prefix={<SearchOutlined />} allowClear value={search} onChange={event => setSearch(event.target.value)} placeholder={t('Search organisation, contact or email')} className="org-requests-search" />
      </div>

      {isMobile ? (
        <>
          <ul className="org-request-list">
            {firstLoad && [0, 1, 2].map(index => <li key={index} className="user-tile org-request-tile"><Skeleton active avatar paragraph={{ rows: 1 }} /></li>)}
            {visible.slice(0, shown).map(row => (
              <li key={row.uid} className="user-tile org-request-tile" role="button" tabIndex={0}
                onClick={() => setViewing(row)}
                onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setViewing(row) } }}>
                <div className="org-request-tile-top">
                  <Avatar size={42} className="user-avatar" icon={!row.organisationName ? <BankOutlined /> : undefined}>{row.organisationName ? initialsOf(row.organisationName) : null}</Avatar>
                  <div className="user-tile-main">
                    <span className="user-tile-name">{row.organisationName || t('Unnamed organisation')}</span>
                    <span className="user-tile-email">{row.contactName}{requestedAt(row) ? ` · ${dayjs(requestedAt(row)).fromNow()}` : ''}</span>
                  </div>
                  <StatusPill status={row.status} />
                </div>
                {row.status === 'pending' && <div className="org-request-tile-actions">{decisionButtons(row)}</div>}
              </li>
            ))}
          </ul>
          {!firstLoad && !visible.length && <Empty className="user-mobile-empty" description={emptyText} />}
          {visible.length > shown && (
            <Button block className="user-mobile-more" onClick={() => setShown(value => value + MOBILE_PAGE)}>
              {t('Show more')} ({visible.length - shown} {t('left')})
            </Button>
          )}
        </>
      ) : (
        <Card className="admin-card org-requests-table" variant="borderless">
          <Table rowKey="uid" dataSource={visible} loading={loading} pagination={{ pageSize: 15, hideOnSinglePage: true }}
            locale={{ emptyText: <Empty description={emptyText} /> }}
            onRow={row => ({ onClick: () => setViewing(row), className: 'org-request-row' })}
            columns={[
              { title: t('Organisation'), key: 'organisation', render: (_, row) => (
                <Space size={12}>
                  <Avatar className="user-avatar">{initialsOf(row.organisationName || '')}</Avatar>
                  <Typography.Text strong>{row.organisationName}</Typography.Text>
                </Space>
              ) },
              { title: t('Contact'), key: 'contact', render: (_, row) => <Space orientation="vertical" size={0}><Typography.Text>{row.contactName}</Typography.Text><Typography.Text type="secondary">{row.email}</Typography.Text></Space> },
              { title: t('Requested'), key: 'createdAt', render: (_, row) => requestedAt(row) ? <span title={dayjs(requestedAt(row)).format('D MMM YYYY, HH:mm')}>{dayjs(requestedAt(row)).fromNow()}</span> : '—' },
              { title: t('Status'), key: 'status', render: (_, row) => <StatusPill status={row.status} /> },
              { title: t('Actions'), key: 'actions', align: 'right', render: (_, row) => row.status === 'pending' ? <Space>{decisionButtons(row)}</Space> : null },
            ]} />
        </Card>
      )}

      <ResponsiveModal
        open={!!viewed}
        onClose={() => setViewing(undefined)}
        className="admin-modal user-profile-sheet"
        footer={viewed?.status === 'pending' ? <div className="user-profile-footer">{decisionButtons(viewed)}</div> : null}
      >
        {viewed && (
          <>
            <header className="user-profile-head">
              <Avatar size={72} className="user-avatar">{initialsOf(viewed.organisationName || '')}</Avatar>
              <h3>{viewed.organisationName || t('Unnamed organisation')}</h3>
              <div className="user-profile-tags"><StatusPill status={viewed.status} /></div>
            </header>
            <ul className="user-profile-details">
              <Detail icon={<UserOutlined />} label={t('Contact')}>{viewed.contactName || '—'}</Detail>
              <Detail icon={<MailOutlined />} label={t('Email')}>{viewed.email ? <a href={`mailto:${viewed.email}`}>{viewed.email}</a> : '—'}</Detail>
              <Detail icon={<PhoneOutlined />} label={t('Phone')}>{viewed.phone ? <a href={`tel:${viewed.phone}`}>{viewed.phone}</a> : '—'}</Detail>
              <Detail icon={<CalendarOutlined />} label={t('Requested')}>{requestedAt(viewed) ? dayjs(requestedAt(viewed)).format('D MMM YYYY, HH:mm') : '—'}</Detail>
              <Detail icon={<FileTextOutlined />} label={t('Details from applicant')}>{viewed.notes || <em>{t('No additional details')}</em>}</Detail>
              {viewed.status !== 'pending' && <Detail icon={<MessageOutlined />} label={t('Review note')}>{viewed.reason || <em>{t('No note given')}</em>}</Detail>}
            </ul>
          </>
        )}
      </ResponsiveModal>
    </DashboardPage>
  )
}
