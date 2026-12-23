import { Avatar } from 'antd'
import type { ManagedUser } from '@/types/operations'
import { useLanguage } from '@/providers/LanguageProvider'

const initialsOf = (name: string, email: string) =>
    (name || email || '').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')

export const UserAvatar = ({ row, size }: { row: Pick<ManagedUser, 'name' | 'email' | 'photoUrl'>, size?: number }) => (
    <Avatar shape="circle" size={size} src={row.photoUrl || undefined} className="user-avatar" style={{ flexShrink: 0 }}>{initialsOf(row.name, row.email) || '?'}</Avatar>
)

export const UserStatusPill = ({ status }: { status: ManagedUser['status'] }) => {
    const { t } = useLanguage()
    return <span className={`user-status-pill is-${status}`}><i />{status === 'active' ? t('Active') : t('Inactive')}</span>
}
