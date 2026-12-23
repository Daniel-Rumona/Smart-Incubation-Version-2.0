import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Alert, App, Avatar, Button, Card, Col, Empty, Flex, Form, Grid, Input, Row, Select, Skeleton, Space, Table, Tag, Typography } from 'antd'
import {
  BankOutlined, CalendarOutlined, CheckOutlined, ClockCircleOutlined, LinkOutlined, MailOutlined, MergeCellsOutlined, PlusOutlined,
  SearchOutlined, SendOutlined, ShopOutlined, SwapOutlined, TeamOutlined, UserOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import DashboardPage from '@/components/shared/DashboardPage'
import ResponsiveModal from '@/components/shared/ResponsiveModal'
import { ModalActions } from '@/components/shared/ModalActions'
import { AdminKpiTile } from '@/components/admin/AdminKpiTile'
import { useLanguage } from '@/providers/LanguageProvider'
import {
  FUNDER_ORG_TYPES, FUNDER_ORG_TYPE_LABELS, confirmFunderOrganisation, convertCompanyFunder, createFunderOrganisation, funderOrgErrorMessage,
  mergeFunderOrganisations, subscribeAllFunderLinks, subscribeFunderAccounts, subscribeFunderOrganisations,
  type FunderLink, type FunderOrgType, type FunderOrganisation, type OldStyleFunder,
} from '@/services/funderOrganisationsService'
import '@/styles/user-management.css'
import '@/styles/funder-organisations.css'

// The same reduction the server uses for its duplicate check (functions/src/funderOrganisations.ts funderNameKey),
// here only to suggest which organisation to merge a new one into.
const FILLER = new Set(['the', 'fund', 'funds', 'foundation', 'trust', 'agency', 'of', 'and', 'for', 'sa', 'south', 'africa', 'pty', 'ltd', 'npc', 'inc'])
const nameKey = (name: string) => {
  const words = name.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(Boolean)
  const kept = words.filter((word) => !FILLER.has(word))
  return (kept.length ? kept : words).join('')
}
const looksAlike = (left: string, right: string) => {
  const [a, b] = [nameKey(left), nameKey(right)]
  if (!a || !b) return false
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  return a === b || (short.length >= 4 && long.includes(short))
}

/** The convert modal's "make a new organisation" choice. */
const NEW_ORG = '__new__'

const LINK_COLORS: Record<FunderLink['status'], string> = { active: 'green', pending: 'gold', declined: 'red', expired: 'default', removed: 'default' }
const MOBILE_PAGE = 10

const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '?'

/** A heading for one part of the page, with an optional count bubble and a line saying what it is for. */
function Section({ id, title, count, hint, tone, extra, children }: { id?: string; title: ReactNode; count?: number; hint?: ReactNode; tone?: 'attention'; extra?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className={['funder-orgs-section', tone ? `is-${tone}` : ''].filter(Boolean).join(' ')}>
      <header className="funder-orgs-section-head">
        <div>
          <h3>{title}{count !== undefined && <span className="funder-orgs-count">{count}</span>}</h3>
          {hint && <p>{hint}</p>}
        </div>
        {extra}
      </header>
      {children}
    </section>
  )
}

function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="user-profile-detail">
      <span className="user-profile-detail-icon">{icon}</span>
      <span className="user-profile-detail-copy"><small>{label}</small><span>{children}</span></span>
    </li>
  )
}

/**
 * System admins: new funder organisations that implementors invited wait here to be confirmed (or merged into one
 * already on the platform), funders made the old way (one company) wait to be converted, and every organisation is
 * listed with its sign-ins and the projects it is linked to. Organisations can also be added here directly.
 */
export default function FunderOrganisationsPage() {
  const { t } = useLanguage()
  const { message, modal } = App.useApp()
  const isMobile = !Grid.useBreakpoint().md
  const [viewing, setViewing] = useState<FunderOrganisation | null>(null)
  const [shown, setShown] = useState(MOBILE_PAGE)
  const [organisations, setOrganisations] = useState<FunderOrganisation[]>([])
  const [links, setLinks] = useState<FunderLink[]>([])
  const [members, setMembers] = useState<Map<string, number>>(new Map())
  const [oldStyle, setOldStyle] = useState<OldStyleFunder[]>([])
  const [adding, setAdding] = useState(false)
  const [addForm] = Form.useForm<{ name: string; type: FunderOrgType }>()
  const addName = Form.useWatch('name', addForm) as string | undefined
  const [converting, setConverting] = useState<OldStyleFunder | null>(null)
  const [convertTarget, setConvertTarget] = useState<string>()
  const [convertForm] = Form.useForm<{ name: string; type: FunderOrgType }>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState<string>()
  const [merging, setMerging] = useState<FunderOrganisation | null>(null)
  const [mergeTarget, setMergeTarget] = useState<string>()

  useEffect(() => {
    const failed = () => { setError(t('Funder organisations could not be loaded.')); setLoading(false) }
    const stops = [
      subscribeFunderOrganisations((rows) => { setOrganisations(rows); setLoading(false); setError('') }, failed),
      subscribeAllFunderLinks(setLinks, failed),
      subscribeFunderAccounts(({ counts, oldStyle: rows }) => { setMembers(counts); setOldStyle(rows) }, () => { setMembers(new Map()); setOldStyle([]) }),
    ]
    return () => stops.forEach((stop) => stop())
  }, [attempt, t])

  const linksByOrg = useMemo(() => {
    const map = new Map<string, FunderLink[]>()
    links.filter((link) => link.status !== 'removed').forEach((link) => map.set(link.funderOrgId, [...(map.get(link.funderOrgId) || []), link]))
    return map
  }, [links])

  const confirmed = useMemo(() => organisations.filter((org) => org.status === 'confirmed'), [organisations])
  const awaiting = useMemo(() => organisations.filter((org) => org.status === 'invited')
    .sort((left, right) => (right.createdAt?.getTime() || 0) - (left.createdAt?.getTime() || 0)), [organisations])
  const listed = useMemo(() => {
    const term = search.trim().toLowerCase()
    return confirmed.filter((org) => (!term || org.name.toLowerCase().includes(term)
      || (linksByOrg.get(org.id) || []).some((link) => link.companyName.toLowerCase().includes(term) || link.programName.toLowerCase().includes(term))))
  }, [confirmed, linksByOrg, search])

  // Start the phone list from the top page again when the search changes.
  const [shownFor, setShownFor] = useState(search)
  if (shownFor !== search) { setShownFor(search); setShown(MOBILE_PAGE) }

  const implementorCount = (org: FunderOrganisation) => new Set((linksByOrg.get(org.id) || []).filter((link) => link.status === 'active').map((link) => link.companyCode)).size
  // The sheet follows the live record, so a confirm or merge made from it shows straight away.
  const viewed = viewing && (organisations.find((org) => org.id === viewing.id) ?? viewing)

  const metrics = useMemo(() => {
    const active = links.filter((link) => link.status === 'active')
    const implementorsByOrg = new Map<string, Set<string>>()
    active.forEach((link) => implementorsByOrg.set(link.funderOrgId, (implementorsByOrg.get(link.funderOrgId) || new Set()).add(link.companyCode)))
    return {
      confirmed: confirmed.length,
      multiImplementor: [...implementorsByOrg.values()].filter((codes) => codes.size > 1).length,
      activeLinks: active.length,
      implementors: new Set(active.map((link) => link.companyCode)).size,
      pendingLinks: links.filter((link) => link.status === 'pending').length,
    }
  }, [confirmed, links])

  const confirmOrg = (org: FunderOrganisation) => modal.confirm({
    title: t('Confirm {name}?', undefined, { name: org.name }),
    content: <Space orientation="vertical">
      <Typography.Text>{t('Invited by {company}. Contact: {contact}.', undefined, { company: org.createdByCompanyName || org.createdByCompany || '—', contact: [org.contactName, org.contactEmail].filter(Boolean).join(', ') || '—' })}</Typography.Text>
      <Typography.Text type="secondary">{t('Confirming lets its people accept programme links and lets other implementors find it. Check it is a real funder and the contact works there.')}</Typography.Text>
    </Space>,
    okText: t('Confirm organisation'),
    onOk: async () => {
      setBusy(`confirm-${org.id}`)
      try {
        await confirmFunderOrganisation(org.id)
        setViewing(null)
        message.success(t('{name} confirmed. Its contact has been emailed.', undefined, { name: org.name }))
      } catch (err) {
        message.error(funderOrgErrorMessage(err, t('The organisation could not be confirmed.'), ''))
        throw err
      } finally {
        setBusy(undefined)
      }
    },
  })

  const openMerge = (org: FunderOrganisation) => {
    setViewing(null)
    setMerging(org)
    setMergeTarget(confirmed.find((candidate) => looksAlike(candidate.name, org.name))?.id)
  }

  const runMerge = async () => {
    if (!merging || !mergeTarget) return
    setBusy('merge')
    try {
      await mergeFunderOrganisations(merging.id, mergeTarget)
      message.success(t('Merged. Its people and programme links moved across.'))
      setMerging(null)
    } catch (err) {
      message.error(funderOrgErrorMessage(err, t('The organisations could not be merged.'), ''))
    } finally {
      setBusy(undefined)
    }
  }

  // Names already on the platform that look like the one being added.
  const addLookalikes = useMemo(() => (addName || '').trim().length >= 3
    ? organisations.filter((org) => org.status !== 'merged' && looksAlike(org.name, addName || ''))
    : [], [addName, organisations])

  const addOrganisation = async () => {
    const values = await addForm.validateFields()
    setBusy('add')
    try {
      const created = await createFunderOrganisation(values)
      message.success(t('{name} added and confirmed.', undefined, { name: created.name }))
      setAdding(false)
      addForm.resetFields()
    } catch (err) {
      message.error(funderOrgErrorMessage(err, t('The organisation could not be added.'), ''))
    } finally {
      setBusy(undefined)
    }
  }

  const openConvert = (row: OldStyleFunder) => {
    setConverting(row)
    setConvertTarget(undefined)
    convertForm.setFieldsValue({ name: '', type: 'other' })
  }

  const runConvert = async () => {
    if (!converting || !convertTarget) return
    const newOrg = convertTarget === NEW_ORG ? await convertForm.validateFields() : undefined
    setBusy('convert')
    try {
      const result = await convertCompanyFunder({ userId: converting.uid, ...(newOrg ? { newOrg } : { orgId: convertTarget }) })
      message.success(t('{name} now funds through {org}, with {count} programmes.', undefined, { name: converting.name, org: result.orgName, count: result.programmes }))
      setConverting(null)
    } catch (err) {
      message.error(funderOrgErrorMessage(err, t('The funder could not be converted.'), ''))
    } finally {
      setBusy(undefined)
    }
  }

  const linkPills = (org: FunderOrganisation) => {
    const rows = linksByOrg.get(org.id) || []
    if (!rows.length) return <Typography.Text type="secondary">{t('No projects linked')}</Typography.Text>
    return <div className="funder-org-links">
      {rows.map((link) => (
        <Tag key={link.id} color={LINK_COLORS[link.status]}>
          {link.companyName} · {link.programName}{link.status === 'active' ? '' : ` (${t(link.status)})`}
        </Tag>
      ))}
    </div>
  }

  const lookalikesOf = (org: FunderOrganisation) => confirmed.filter((candidate) => candidate.id !== org.id && looksAlike(candidate.name, org.name))

  const awaitingActions = (org: FunderOrganisation) => <>
    <Button icon={<MergeCellsOutlined />} disabled={!confirmed.length} onClick={(event) => { event.stopPropagation(); openMerge(org) }}>{t('Merge')}</Button>
    <Button type="primary" icon={<CheckOutlined />} loading={busy === `confirm-${org.id}`} onClick={(event) => { event.stopPropagation(); confirmOrg(org) }}>{t('Confirm')}</Button>
  </>

  const tileKeys = (org: FunderOrganisation) => ({
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => setViewing(org),
    onKeyDown: (event: KeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setViewing(org) } },
  })

  const firstLoad = loading && !organisations.length
  const skeletonTiles = firstLoad && [0, 1, 2].map((index) => <li key={index} className="user-tile funder-tile"><Skeleton active avatar paragraph={{ rows: 1 }} /></li>)
  const listEmptyText = search ? t('No funder matches that search.') : t('No confirmed funder organisations yet. Implementors invite them from a programme\'s funders.')

  return <DashboardPage className="admin-overview funder-orgs-page">
    <header className="funder-orgs-head">
      <Typography.Title level={2}>{t('Funder organisations')}</Typography.Title>
      <Typography.Paragraph type="secondary">{t('Confirm funders that implementors invite, convert funders made the old way, and see who each organisation funds.')}</Typography.Paragraph>
    </header>

    {error && <Alert type="error" showIcon message={error} action={<Button onClick={() => setAttempt((value) => value + 1)}>{t('Try again')}</Button>} />}

    <Row gutter={[16, 16]}>
      <Col xs={24} sm={12} xl={6}><AdminKpiTile onMobile compact loading={firstLoad} icon={<BankOutlined />} label={t('Funder organisations')} value={metrics.confirmed} note={t('{count} with more than one implementor', undefined, { count: metrics.multiImplementor })} /></Col>
      <Col xs={24} sm={12} xl={6}><AdminKpiTile onMobile compact loading={firstLoad} icon={<ClockCircleOutlined />} label={t('To confirm')} value={awaiting.length} note={awaiting.length ? t('Invited by implementors') : t('Nothing waiting')} /></Col>
      <Col xs={24} sm={12} xl={6}><AdminKpiTile compact loading={firstLoad} icon={<LinkOutlined />} label={t('Active programme links')} value={metrics.activeLinks} note={t('Across {count} implementors', undefined, { count: metrics.implementors })} /></Col>
      <Col xs={24} sm={12} xl={6}><AdminKpiTile compact loading={firstLoad} icon={<SendOutlined />} label={t('Requests with funders')} value={metrics.pendingLinks} note={t('Not answered yet. They expire after 30 days')} /></Col>
    </Row>

    {/* Only while there's something to confirm. */}
    {awaiting.length > 0 && (
      <Section id="funder-orgs-awaiting" tone="attention" title={t('Waiting for you to confirm')} count={awaiting.length} hint={t('Implementors invited these funders. Confirm a real funder, or merge it into one already on the platform.')}>
        {isMobile ? (
          <ul className="funder-tile-list">
            {awaiting.map((org) => {
              const similar = lookalikesOf(org)
              return (
                <li key={org.id} className="user-tile funder-tile" {...tileKeys(org)}>
                  <div className="funder-tile-top">
                    <Avatar size={42} className="user-avatar">{initialsOf(org.name)}</Avatar>
                    <div className="user-tile-main">
                      <span className="user-tile-name">{org.name}</span>
                      <span className="user-tile-email">{t('Invited by {company}', undefined, { company: org.createdByCompanyName || org.createdByCompany || '—' })}{org.createdAt ? ` · ${dayjs(org.createdAt).format('D MMM')}` : ''}</span>
                    </div>
                  </div>
                  {similar.length > 0 && <span className="funder-lookalike-note">{t('Looks like {name}', undefined, { name: similar.map((row) => row.name).join(', ') })}</span>}
                  <div className="funder-tile-actions">{awaitingActions(org)}</div>
                </li>
              )
            })}
          </ul>
        ) : (
          <Card className="admin-card funder-orgs-table" variant="borderless">
            <Table
              rowKey="id"
              dataSource={awaiting}
              pagination={false}
              onRow={(org) => ({ onClick: () => setViewing(org), className: 'funder-orgs-row' })}
              columns={[
                {
                  title: t('Organisation'),
                  key: 'name',
                  render: (_, org) => {
                    const similar = lookalikesOf(org)
                    return <Space size={12}>
                      <Avatar className="user-avatar">{initialsOf(org.name)}</Avatar>
                      <Space orientation="vertical" size={2}>
                        <Typography.Text strong>{org.name}</Typography.Text>
                        <Typography.Text type="secondary">{t(FUNDER_ORG_TYPE_LABELS[org.type])}</Typography.Text>
                        {similar.length > 0 && <Tag color="orange">{t('Looks like {name}', undefined, { name: similar.map((row) => row.name).join(', ') })}</Tag>}
                      </Space>
                    </Space>
                  },
                },
                { title: t('Invited by'), key: 'company', render: (_, org) => org.createdByCompanyName || org.createdByCompany || '—' },
                { title: t('Contact'), key: 'contact', render: (_, org) => <Space orientation="vertical" size={0}><Typography.Text>{org.contactName || '—'}</Typography.Text><Typography.Text type="secondary">{org.contactEmail}</Typography.Text></Space> },
                { title: t('Invited'), key: 'createdAt', render: (_, org) => (org.createdAt ? dayjs(org.createdAt).format('D MMM YYYY') : '—') },
                { title: t('Actions'), key: 'actions', align: 'right', render: (_, org) => <Space>{awaitingActions(org)}</Space> },
              ]}
            />
          </Card>
        )}
      </Section>
    )}

    {/* Only while funders made the old way (one company) are left to convert. */}
    {oldStyle.length > 0 && (
      <Section tone="attention" title={t('Funders to convert')} count={oldStyle.length} hint={t('These funders belong to one company, the old way. Converting moves them to a funder organisation, so one sign-in can cover every implementor they fund.')}>
        {isMobile ? (
          <ul className="funder-tile-list">
            {oldStyle.map((row) => (
              <li key={row.uid} className="user-tile funder-tile is-static">
                <div className="funder-tile-top">
                  <Avatar size={42} className="user-avatar">{initialsOf(row.name)}</Avatar>
                  <div className="user-tile-main">
                    <span className="user-tile-name">{row.name}</span>
                    <span className="user-tile-email">{row.email}</span>
                  </div>
                  {!row.active && <span className="user-status-pill is-inactive"><i />{t('Inactive')}</span>}
                </div>
                <div className="funder-tile-facts">
                  <span><ShopOutlined /> {row.companyCode}</span>
                  <span><LinkOutlined /> {row.programIds.length ? t('{count} programmes', undefined, { count: row.programIds.length }) : t('All of the company\'s')}</span>
                </div>
                <div className="funder-tile-actions is-single">
                  <Button type="primary" icon={<SwapOutlined />} onClick={() => openConvert(row)}>{t('Convert to organisation')}</Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Card className="admin-card funder-orgs-table" variant="borderless">
            <Table
              rowKey="uid"
              dataSource={oldStyle}
              pagination={false}
              columns={[
                { title: t('Funder'), key: 'name', render: (_, row) => <Space size={12}><Avatar className="user-avatar">{initialsOf(row.name)}</Avatar><Space orientation="vertical" size={0}><Typography.Text strong>{row.name}</Typography.Text><Typography.Text type="secondary">{row.email}</Typography.Text>{!row.active && <Tag>{t('Inactive')}</Tag>}</Space></Space> },
                { title: t('Company'), dataIndex: 'companyCode' },
                { title: t('Programmes'), key: 'programmes', render: (_, row) => (row.programIds.length ? t('{count} programmes', undefined, { count: row.programIds.length }) : t('All of the company\'s')) },
                { title: t('Actions'), key: 'actions', align: 'right', render: (_, row) => <Button type="primary" icon={<SwapOutlined />} onClick={() => openConvert(row)}>{t('Convert')}</Button> },
              ]}
            />
          </Card>
        )}
      </Section>
    )}

    <Section
      title={t('All funder organisations')}
      count={firstLoad ? undefined : confirmed.length}
      extra={!isMobile && <Space className="funder-orgs-tools">
        <Input allowClear prefix={<SearchOutlined />} placeholder={t('Search funders, implementors or programmes')} value={search} onChange={(event) => setSearch(event.target.value)} className="funder-orgs-search" />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { addForm.setFieldsValue({ name: '', type: 'other' }); setAdding(true) }}>{t('Add funder organisation')}</Button>
      </Space>}
    >
      {isMobile ? (
        <>
          <div className="funder-orgs-mobile-tools">
            <Input allowClear prefix={<SearchOutlined />} placeholder={t('Search funders or programmes')} value={search} onChange={(event) => setSearch(event.target.value)} />
            <Button type="primary" icon={<PlusOutlined />} onClick={() => { addForm.setFieldsValue({ name: '', type: 'other' }); setAdding(true) }}>{t('Add')}</Button>
          </div>
          <ul className="funder-tile-list">
            {skeletonTiles}
            {listed.slice(0, shown).map((org) => (
              <li key={org.id} className="user-tile funder-tile" {...tileKeys(org)}>
                <div className="funder-tile-top">
                  <Avatar size={42} className="user-avatar">{initialsOf(org.name)}</Avatar>
                  <div className="user-tile-main">
                    <span className="user-tile-name">{org.name}</span>
                    <span className="user-tile-email">{t(FUNDER_ORG_TYPE_LABELS[org.type])}</span>
                  </div>
                </div>
                <div className="funder-tile-stats">
                  <span><b>{implementorCount(org)}</b>{t('Implementors')}</span>
                  <span><b>{members.get(org.id) || 0}</b>{t('Sign-ins')}</span>
                  <span><b>{(linksByOrg.get(org.id) || []).length}</b>{t('Projects')}</span>
                </div>
              </li>
            ))}
          </ul>
          {!firstLoad && !listed.length && <Empty className="user-mobile-empty" image={Empty.PRESENTED_IMAGE_SIMPLE} description={listEmptyText} />}
          {listed.length > shown && (
            <Button block className="user-mobile-more" onClick={() => setShown((value) => value + MOBILE_PAGE)}>
              {t('Show more')} ({listed.length - shown} {t('left')})
            </Button>
          )}
        </>
      ) : (
        <Card className="admin-card funder-orgs-table" variant="borderless">
          <Table
            rowKey="id"
            loading={loading}
            dataSource={listed}
            pagination={{ pageSize: 15, hideOnSinglePage: true }}
            onRow={(org) => ({ onClick: () => setViewing(org), className: 'funder-orgs-row' })}
            locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={listEmptyText} /> }}
            columns={[
              { title: t('Organisation'), key: 'name', render: (_, org) => <Space size={12}><Avatar className="user-avatar">{initialsOf(org.name)}</Avatar><Space orientation="vertical" size={0}><Typography.Text strong>{org.name}</Typography.Text><Typography.Text type="secondary">{t(FUNDER_ORG_TYPE_LABELS[org.type])}</Typography.Text></Space></Space> },
              { title: t('Implementors'), key: 'implementors', width: 120, render: (_, org) => implementorCount(org) },
              { title: t('Sign-ins'), key: 'members', width: 100, render: (_, org) => members.get(org.id) || 0 },
              { title: t('Linked projects'), key: 'links', render: (_, org) => linkPills(org) },
            ]}
          />
        </Card>
      )}
    </Section>

    {/* Read-only details of one organisation; awaiting ones can be confirmed or merged from here. */}
    <ResponsiveModal
      open={!!viewed}
      onClose={() => setViewing(null)}
      className="admin-modal user-profile-sheet"
      footer={viewed?.status === 'invited' ? <div className="user-profile-footer">{awaitingActions(viewed)}</div> : null}
    >
      {viewed && (
        <>
          <header className="user-profile-head">
            <Avatar size={72} className="user-avatar">{initialsOf(viewed.name)}</Avatar>
            <h3>{viewed.name}</h3>
            <div className="user-profile-tags">
              <span className="funder-type-pill">{t(FUNDER_ORG_TYPE_LABELS[viewed.type])}</span>
              <span className={`user-status-pill ${viewed.status === 'confirmed' ? 'is-active' : 'is-pending'}`}><i />{viewed.status === 'confirmed' ? t('Confirmed') : t('Awaiting confirmation')}</span>
            </div>
          </header>
          <div className="funder-sheet-stats">
            <span><b>{implementorCount(viewed)}</b>{t('Implementors')}</span>
            <span><b>{members.get(viewed.id) || 0}</b>{t('Sign-ins')}</span>
            <span><b>{(linksByOrg.get(viewed.id) || []).length}</b>{t('Projects')}</span>
          </div>
          {viewed.status === 'invited' && lookalikesOf(viewed).length > 0 && (
            <Alert type="warning" showIcon className="funder-sheet-alert" message={t('Looks like {name}', undefined, { name: lookalikesOf(viewed).map((row) => row.name).join(', ') })} description={t('If it is the same funder, merge it instead of confirming.')} />
          )}
          <ul className="user-profile-details">
            {(viewed.contactName || viewed.contactEmail) && <Detail icon={<UserOutlined />} label={t('Contact')}>{viewed.contactName || '—'}</Detail>}
            {viewed.contactEmail && <Detail icon={<MailOutlined />} label={t('Email')}><a href={`mailto:${viewed.contactEmail}`}>{viewed.contactEmail}</a></Detail>}
            {(viewed.createdByCompanyName || viewed.createdByCompany) && <Detail icon={<TeamOutlined />} label={t('Invited by')}>{viewed.createdByCompanyName || viewed.createdByCompany}</Detail>}
            {viewed.createdAt && <Detail icon={<CalendarOutlined />} label={t('Added')}>{dayjs(viewed.createdAt).format('D MMM YYYY')}</Detail>}
          </ul>
          <h4 className="funder-sheet-subhead">{t('Linked projects')}</h4>
          {(linksByOrg.get(viewed.id) || []).length ? (
            <ul className="funder-sheet-links">
              {(linksByOrg.get(viewed.id) || []).map((link) => (
                <li key={link.id}>
                  <span className="funder-sheet-link-copy"><strong>{link.programName}</strong><small>{link.companyName}</small></span>
                  <span className={`funder-link-pill is-${link.status}`}>{t(link.status === 'active' ? 'Active' : link.status === 'pending' ? 'Pending' : link.status === 'declined' ? 'Declined' : 'Expired')}</span>
                </li>
              ))}
            </ul>
          ) : <Typography.Text type="secondary">{t('No projects linked')}</Typography.Text>}
        </>
      )}
    </ResponsiveModal>

    <ResponsiveModal
      open={!!merging}
      title={t('Merge {name} into another funder', undefined, { name: merging?.name || '' })}
      onClose={() => setMerging(null)}
      className="admin-modal"
      footer={<ModalActions><Button type="primary" icon={<MergeCellsOutlined />} disabled={!mergeTarget} loading={busy === 'merge'} onClick={() => void runMerge()}>{t('Merge')}</Button></ModalActions>}
    >
      <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <Typography.Text type="secondary">{t('Its people and programme links move to the organisation you choose, and this one is closed. Where both are linked to the same programme, the link further along is kept.')}</Typography.Text>
        <Select
          showSearch
          size="large"
          optionFilterProp="label"
          value={mergeTarget}
          onChange={setMergeTarget}
          placeholder={t('Choose a confirmed funder organisation')}
          options={confirmed.filter((org) => org.id !== merging?.id).map((org) => ({ value: org.id, label: org.name }))}
          style={{ width: '100%' }}
        />
        {mergeTarget && merging && <Flex vertical gap={4}>
          <Typography.Text>{t('Moves across')}:</Typography.Text>
          <Typography.Text type="secondary">{t('{count} sign-ins', undefined, { count: members.get(merging.id) || 0 })} · {t('{count} programme links', undefined, { count: (linksByOrg.get(merging.id) || []).length })}</Typography.Text>
        </Flex>}
      </Space>
    </ResponsiveModal>

    <ResponsiveModal
      open={adding}
      title={t('Add funder organisation')}
      onClose={() => setAdding(false)}
      className="admin-modal"
      footer={<ModalActions><Button type="primary" icon={<CheckOutlined />} loading={busy === 'add'} onClick={() => void addOrganisation()}>{t('Add and confirm')}</Button></ModalActions>}
    >
      <Typography.Paragraph type="secondary">{t('Added here, it is confirmed straight away. Implementors can then find it and ask it to accept their programmes.')}</Typography.Paragraph>
      <Form form={addForm} layout="vertical" requiredMark={false} initialValues={{ type: 'other' }}>
        <Form.Item name="name" label={t('Organisation name')} rules={[{ required: true, whitespace: true, min: 2, message: t('Enter the funder organisation\'s name.') }]} style={{ marginBottom: addLookalikes.length ? 8 : undefined }}>
          <Input size="large" maxLength={120} placeholder="Sibanye Trust" />
        </Form.Item>
        {addLookalikes.length > 0 && (
          <Alert type="warning" showIcon className="funder-lookalike" message={t('A similar funder is already on the platform')} description={addLookalikes.map((org) => org.name).join(', ')} />
        )}
        <Form.Item name="type" label={t('Type')}>
          <Select size="large" options={FUNDER_ORG_TYPES.map((value) => ({ value, label: t(FUNDER_ORG_TYPE_LABELS[value]) }))} />
        </Form.Item>
      </Form>
    </ResponsiveModal>

    <ResponsiveModal
      open={!!converting}
      title={t('Convert {name}', undefined, { name: converting?.name || '' })}
      onClose={() => setConverting(null)}
      className="admin-modal"
      footer={<ModalActions><Button type="primary" icon={<SwapOutlined />} disabled={!convertTarget} loading={busy === 'convert'} onClick={() => void runConvert()}>{t('Convert')}</Button></ModalActions>}
    >
      {converting && <Space orientation="vertical" size={12} style={{ width: '100%' }}>
        <Typography.Text type="secondary">
          {converting.programIds.length
            ? t('Their {count} programmes at {company} become accepted links of the organisation you choose, and their company code is cleared. They keep seeing the same data.', undefined, { count: converting.programIds.length, company: converting.companyCode })
            : t('Every programme {company} runs today becomes an accepted link of the organisation you choose, and their company code is cleared. They keep seeing the same data.', undefined, { company: converting.companyCode })}
        </Typography.Text>
        <Select
          showSearch
          size="large"
          optionFilterProp="label"
          value={convertTarget}
          onChange={setConvertTarget}
          placeholder={t('Choose the funder organisation they work for')}
          options={[
            { value: NEW_ORG, label: t('+ New funder organisation') },
            ...confirmed.map((org) => ({ value: org.id, label: org.name })),
          ]}
          style={{ width: '100%' }}
        />
        {convertTarget === NEW_ORG && (
          <Form form={convertForm} layout="vertical" requiredMark={false} initialValues={{ type: 'other' }}>
            <Form.Item name="name" label={t('Organisation name')} rules={[{ required: true, whitespace: true, min: 2, message: t('Enter the funder organisation\'s name.') }]}>
              <Input size="large" maxLength={120} placeholder="Sibanye Trust" />
            </Form.Item>
            <Form.Item name="type" label={t('Type')}>
              <Select size="large" options={FUNDER_ORG_TYPES.map((value) => ({ value, label: t(FUNDER_ORG_TYPE_LABELS[value]) }))} />
            </Form.Item>
          </Form>
        )}
      </Space>}
    </ResponsiveModal>
  </DashboardPage>
}
