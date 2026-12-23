import { Badge, Button, Dropdown, Empty, Input, Popconfirm, Skeleton, Tag, type MenuProps } from 'antd'
import { DeleteOutlined, EditOutlined, MoreOutlined, ReloadOutlined, SearchOutlined, SlidersOutlined, UserAddOutlined, UserDeleteOutlined } from '@ant-design/icons'
import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import { AdminRoleTag } from '@/components/admin/AdminKpiTile'
import { UserAvatar, UserStatusPill } from '@/components/admin/UserBits'
import type { ManagedUser } from '@/types/operations'
import { useLanguage } from '@/providers/LanguageProvider'

const PAGE = 10

type Props = {
    rows: ManagedUser[]
    loading: boolean
    search: string
    onSearch: (value: string) => void
    roleFilter: string
    roleOptions: Array<{ value: string, label: string }>
    onRoleFilter: (value: string) => void
    onRefresh: () => void
    onAdd: () => void
    /** Only for system admins; leaves the More menu out otherwise. */
    onCleanOrphans?: () => void
    cleaningOrphans?: boolean
    onView: (row: ManagedUser) => void
    onEdit: (row: ManagedUser) => void
    onDelete: (row: ManagedUser) => void
}

/** Stops a tap on a tile's own buttons from also opening the profile. */
const stop = (event: MouseEvent | KeyboardEvent) => event.stopPropagation()

/**
 * Phones: the users list sits straight on the page as tiles (the same surface as the metric tiles), each with its
 * quick actions beside it. Tapping a tile opens the read-only profile.
 */
export const UserMobileList = ({ rows, loading, search, onSearch, roleFilter, roleOptions, onRoleFilter, onRefresh, onAdd, onCleanOrphans, cleaningOrphans, onView, onEdit, onDelete }: Props) => {
    const { t } = useLanguage()
    const [shown, setShown] = useState(PAGE)
    // A new search or filter starts the list from the top again.
    const [shownFor, setShownFor] = useState(`${search}|${roleFilter}`)
    if (shownFor !== `${search}|${roleFilter}`) {
        setShownFor(`${search}|${roleFilter}`)
        setShown(PAGE)
    }
    const roleLabel = roleOptions.find((option) => option.value === roleFilter)?.label
    const roleMenu: MenuProps = {
        items: roleOptions.map((option) => ({ key: option.value, label: option.label })),
        selectable: true,
        selectedKeys: [roleFilter],
        onClick: ({ key }) => onRoleFilter(key),
    }
    const moreMenu: MenuProps = {
        items: [{ key: 'orphans', danger: true, icon: <UserDeleteOutlined />, label: t('Clean orphan records') }],
        onClick: () => onCleanOrphans?.(),
    }

    return (
        <section className="user-mobile">
            <div className="user-mobile-search">
                <Input size="large" prefix={<SearchOutlined />} value={search} onChange={(event) => onSearch(event.target.value)} placeholder={t('Search users')} allowClear />
                <Dropdown menu={roleMenu} trigger={['click']} placement="bottomRight">
                    <Badge dot={roleFilter !== 'all'} offset={[-6, 6]}>
                        <Button size="large" shape="circle" icon={<SlidersOutlined />} aria-label={t('Filter by role')} />
                    </Badge>
                </Dropdown>
            </div>

            <div className="user-mobile-bar">
                <div className="user-mobile-count">
                    <strong>{rows.length}</strong> {rows.length === 1 ? t('user') : t('users')}
                    {roleFilter !== 'all' && <Tag closable onClose={() => onRoleFilter('all')} className="user-mobile-chip">{roleLabel?.replace(/\s*\(\d+\)$/, '')}</Tag>}
                </div>
                <div className="user-mobile-bar-actions">
                    <Button shape="circle" icon={<ReloadOutlined />} loading={loading && !!rows.length} onClick={onRefresh} aria-label={t('Refresh')} />
                    {onCleanOrphans && (
                        <Dropdown menu={moreMenu} trigger={['click']} placement="bottomRight">
                            <Button shape="circle" icon={<MoreOutlined />} loading={cleaningOrphans} aria-label={t('More actions')} />
                        </Dropdown>
                    )}
                    <Button type="primary" shape="round" icon={<UserAddOutlined />} onClick={onAdd}>{t('Add user')}</Button>
                </div>
            </div>

            {loading && !rows.length ? (
                <ul className="user-mobile-list">
                    {[0, 1, 2, 3].map((index) => <li key={index} className="user-tile"><Skeleton active avatar title paragraph={{ rows: 1 }} /></li>)}
                </ul>
            ) : !rows.length ? (
                <Empty className="user-mobile-empty" description={t('No users match your filters.')} />
            ) : (
                <>
                    <ul className="user-mobile-list">
                        {rows.slice(0, shown).map((row) => (
                            <li
                                key={row.id}
                                className="user-tile"
                                role="button"
                                tabIndex={0}
                                aria-label={t('View {name}', undefined, { name: row.name || row.email })}
                                onClick={() => onView(row)}
                                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onView(row) } }}
                            >
                                <UserAvatar row={row} size={44} />
                                <div className="user-tile-main">
                                    <strong className="user-tile-name">{row.name || row.email}</strong>
                                    <span className="user-tile-email">{row.email}</span>
                                    <div className="user-tile-tags"><AdminRoleTag role={row.role} /><UserStatusPill status={row.status} /></div>
                                </div>
                                <div className="user-tile-actions" onClick={stop} onKeyDown={stop}>
                                    <Button shape="circle" icon={<EditOutlined />} onClick={() => onEdit(row)} aria-label={t('Edit user')} />
                                    <Popconfirm title={t('Remove this user record?')} okButtonProps={{ danger: true }} onConfirm={() => onDelete(row)} placement="topRight">
                                        <Button shape="circle" danger icon={<DeleteOutlined />} aria-label={t('Delete')} />
                                    </Popconfirm>
                                </div>
                            </li>
                        ))}
                    </ul>
                    {shown < rows.length && (
                        <Button block shape="round" className="user-mobile-more" onClick={() => setShown((count) => count + PAGE)}>
                            {t('Show more ({count} left)', undefined, { count: rows.length - shown })}
                        </Button>
                    )}
                </>
            )}
        </section>
    )
}
