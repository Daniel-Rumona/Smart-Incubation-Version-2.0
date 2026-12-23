import { Button, Popconfirm } from 'antd'
import { AppstoreOutlined, BankOutlined, DeleteOutlined, EditOutlined, MailOutlined, PhoneOutlined, ProjectOutlined, WhatsAppOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'
import { AdminRoleTag } from '@/components/admin/AdminKpiTile'
import { UserAvatar, UserStatusPill } from '@/components/admin/UserBits'
import ResponsiveModal from '@/components/shared/ResponsiveModal'
import { FEATURE_PERMISSION_OPTIONS, getRolePermissions } from '@/config/permissions'
import type { ManagedUser } from '@/types/operations'
import { useLanguage } from '@/providers/LanguageProvider'

type Props = {
    user?: ManagedUser
    onClose: () => void
    onEdit: (user: ManagedUser) => void
    onDelete: (user: ManagedUser) => void
}

const Detail = ({ icon, label, children }: { icon: ReactNode, label: string, children: ReactNode }) => (
    <li className="user-profile-detail">
        <span className="user-profile-detail-icon">{icon}</span>
        <span className="user-profile-detail-copy">
            <small>{label}</small>
            <span>{children}</span>
        </span>
    </li>
)

/** Read-only view of one account, opened from the users list; Edit hands over to the edit form. */
export const UserProfileSheet = ({ user, onClose, onEdit, onDelete }: Props) => {
    const { t } = useLanguage()
    const permissions = user ? user.permissions || getRolePermissions(user.role) : []
    const features = FEATURE_PERMISSION_OPTIONS.filter((option) => permissions.includes(option.value)).length
    const phoneLine = (phone?: string, whatsApp?: boolean) => phone
        ? <>{phone}{whatsApp && <span className="user-profile-whatsapp"><WhatsAppOutlined /> {t('WhatsApp')}</span>}</>
        : null

    return (
        <ResponsiveModal
            open={!!user}
            onClose={onClose}
            width={520}
            centered
            className="admin-modal user-profile-sheet"
            title={t('User profile')}
            footer={user && (
                <div className="user-profile-footer">
                    <Popconfirm title={t('Remove this user record?')} okButtonProps={{ danger: true }} onConfirm={() => onDelete(user)}>
                        <Button shape="round" size="large" danger icon={<DeleteOutlined />}>{t('Delete')}</Button>
                    </Popconfirm>
                    <Button shape="round" size="large" type="primary" icon={<EditOutlined />} onClick={() => onEdit(user)}>{t('Edit user')}</Button>
                </div>
            )}
        >
            {user && (
                <>
                    <header className="user-profile-head">
                        <UserAvatar row={user} size={72} />
                        <h3>{user.name || user.email}</h3>
                        <div className="user-profile-tags"><AdminRoleTag role={user.role} /><UserStatusPill status={user.status} /></div>
                    </header>
                    <ul className="user-profile-details">
                        <Detail icon={<MailOutlined />} label={t('Email')}><a href={`mailto:${user.email}`}>{user.email}</a></Detail>
                        <Detail icon={<PhoneOutlined />} label={t('Primary phone')}>{phoneLine(user.phone, user.phoneIsWhatsApp) || <em>{t('Not provided')}</em>}</Detail>
                        {user.alternativePhone && <Detail icon={<PhoneOutlined />} label={t('Alternative phone')}>{phoneLine(user.alternativePhone, user.alternativePhoneIsWhatsApp)}</Detail>}
                        {user.funderOrgName
                            ? <Detail icon={<BankOutlined />} label={t('Funder organisation')}>{user.funderOrgName}</Detail>
                            : <Detail icon={<BankOutlined />} label={t('Company code')}>{user.companyCode || <em>{t('None')}</em>}</Detail>}
                        {!!user.assignedProgramIds?.length && (
                            <Detail icon={<ProjectOutlined />} label={t('Programmes')}>{t('{count} linked', undefined, { count: user.assignedProgramIds.length })}</Detail>
                        )}
                        <Detail icon={<AppstoreOutlined />} label={t('permissions.featureAccess')}>{t('{count} of {total} enabled', undefined, { count: features, total: FEATURE_PERMISSION_OPTIONS.length })}</Detail>
                    </ul>
                </>
            )}
        </ResponsiveModal>
    )
}
