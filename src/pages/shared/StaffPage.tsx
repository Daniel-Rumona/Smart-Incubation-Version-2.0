import { Alert, App, Avatar, Button, Card, Col, Dropdown, Form, Input, Row, Segmented, Select, Skeleton, Space, Switch, Tag, Tooltip, Typography, type MenuProps, type TableProps } from 'antd'
import { AimOutlined, ArrowLeftOutlined, ArrowRightOutlined, CheckCircleOutlined, ClockCircleOutlined, CloseOutlined, NotificationOutlined, SendOutlined, DeleteOutlined, EditOutlined, LockOutlined, MoreOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, StopOutlined, TeamOutlined, UserSwitchOutlined, WhatsAppOutlined } from '@ant-design/icons'
import ResponsiveModal from '@/components/shared/ResponsiveModal'
import { WeekHoursEditor } from '@/components/shared/WeekHoursEditor'
import { CompanyClosuresEditor } from '@/components/shared/CompanyClosuresEditor'
import { ClosureNoticeSheet } from '@/components/shared/ClosureNoticeSheet'
import { describeClosure, upcomingHolidayClosure, type Closure } from '@/utils/closureNotice'
import { areasFor, coversAllAreas, canManageWorkSettings, closureNoticeKey, listCompanyAreasOfSupport, saveCompanyCalendar, saveConsultantWork, saveRequireConsultantAcceptance, useCompanyWorkSettingsState, type CompanyCalendar, type CompanyWorkSettings, type WorkWindow } from '@/services/companyWorkSettingsService'
import dayjs from 'dayjs'
import { useEffect, useMemo, useState } from 'react'
import { countryFromPhone, providersForCountry } from '@/config/phoneProviders'
import '@/styles/staff-modal.css'
import DashboardMetricCard from '@/components/shared/DashboardMetricCard'
import DashboardPage from '@/components/shared/DashboardPage'
import { FilterBar } from '@/components/shared/FilterBar'
import { FeaturePermissionsField } from '@/components/shared/FeaturePermissionsField'
import { ResponsiveDataView } from '@/components/shared/ResponsiveDataView'
import { USER_ROLES, type UserRole } from '@/config/roles'
import { listWorkspacePrograms } from '@/services/workspaceProgramsService'
import { useFullIdentity } from '@/hooks/useFullIdentity'
import { useTeamSize } from '@/hooks/useTeamSize'
import { useLanguage } from '@/providers/LanguageProvider'
import { createOperationsStaff, deleteOperationsStaff, listOperationsStaff, updateOperationsStaff, type StaffValues } from '@/services/operationsStaffService'
import type { IdentityPermission } from '@/types/identity'
import type { ManagedUser } from '@/types/operations'
import { getRolePermissions } from '@/config/permissions'

type StaffForm = Omit<ManagedUser, 'id' | 'status' | 'companyCode'> & { active: boolean }
type Section = 'details' | 'access' | 'work'
type WorkDraft = { areas: string[]; allAreas: boolean; ownHours: boolean; hours: WorkWindow[] }

// The "All areas" choice in the areas list (stored as allAreas, not as an area).
const ALL_AREAS = "__all_areas__"

const SECTION_ORDER: Section[] = ['details', 'access', 'work']
// Details can't be passed (adding) or saved until these match; the Phone number field uses the same pattern.
const PHONE_PATTERN = /^\+?[0-9\s-]{8,16}$/

type RoleCardsProps = {
    value?: UserRole
    onChange?: (role: UserRole) => void
    options: Array<{ value: UserRole, label: string }>
    disabled?: boolean
}

const RoleCards = ({ value, onChange, options, disabled }: RoleCardsProps) => (
    <div className="staff-role-cards" role="radiogroup" aria-disabled={disabled}>
        {options.map((option) => (
            <button key={option.value} type="button" role="radio" disabled={disabled} aria-checked={value === option.value} className={`staff-role-card${value === option.value ? ' is-selected' : ''}`} onClick={() => { if (value !== option.value) onChange?.(option.value) }}>
                <Avatar size={28} icon={option.value === USER_ROLES.CONSULTANT ? <TeamOutlined /> : <UserSwitchOutlined />} />
                <strong>{option.label}</strong>
            </button>
        ))}
    </div>
)

const samePermissions = (left: IdentityPermission[] = [], right: IdentityPermission[] = []) =>
    left.length === right.length && left.every((permission) => right.includes(permission))

const initials = (row: ManagedUser) => (row.name || row.email).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

// The work a consultant has saved, or company hours and no areas when nothing is saved yet.
const savedWork = (settings: CompanyWorkSettings | null, uid?: string): WorkDraft => {
    const own = uid ? settings?.consultants[uid]?.hours : undefined
    return { areas: areasFor(settings, uid), allAreas: coversAllAreas(settings, uid), ownHours: !!own?.length, hours: own?.length ? own : settings?.operatingHours || [] }
}

const sameWork = (left: WorkDraft, right: WorkDraft) => JSON.stringify(left) === JSON.stringify(right)

// Whether the form differs from what was loaded into it (permissions compared as a set).
const formChanged = (current: Partial<StaffForm>, initial?: StaffForm) => {
    if (!initial) return false
    const text = (value: unknown) => String(value ?? '').trim()
    return text(current.name) !== text(initial.name)
        || current.role !== initial.role
        || text(current.phone) !== text(initial.phone)
        || text(current.phoneProvider) !== text(initial.phoneProvider)
        || Boolean(current.phoneIsWhatsApp) !== Boolean(initial.phoneIsWhatsApp)
        || Boolean(current.active) !== Boolean(initial.active)
        || !samePermissions(current.permissions, initial.permissions)
        || [...(current.assignedProgramIds || [])].sort().join('|') !== [...(initial.assignedProgramIds || [])].sort().join('|')
}

/** Roles whose work is tied to particular programmes; empty means all of the company's programmes. */
const PROGRAMME_SCOPED_ROLES: UserRole[] = [USER_ROLES.PROJECT_ADMIN, USER_ROLES.CONSULTANT, USER_ROLES.FUNDER]
/** Roles that always run on their defaults, so they have no Access step. */
const FIXED_ACCESS_ROLES: UserRole[] = [USER_ROLES.ADMIN, USER_ROLES.FUNDER]

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
// Monday first, matching WeekHoursEditor.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const closureRange = (closure: Closure) =>
    closure.from === closure.to ? dayjs(closure.from).format('ddd D MMM') : `${dayjs(closure.from).format('ddd D MMM')} to ${dayjs(closure.to).format('ddd D MMM')}`

// Error codes thrown by operationsStaffService and the staff Cloud Functions, mapped to what the manager should read.
const STAFF_ERRORS: Record<string, string> = {
    email_already_exists: 'Someone with this email already has an account.',
    permission_denied: "You don't have permission to manage this staff member.",
    forbidden: "You don't have permission to manage this staff member.",
    user_not_found: 'This staff member no longer exists. Refresh the list.',
    self_lockout: "You can't change your own role or deactivate your own account.",
    self_delete: "You can't delete your own account.",
    self_permissions: "You can't change your own access. Ask another manager on your team.",
}

export const StaffPage = () => {
    const { message, modal } = App.useApp()
    // A director running the programme alone who adds someone is asked once whether to switch to a team.
    const { isSoloDirector, changeTeamSize } = useTeamSize()
    const { t } = useLanguage()
    const { user } = useFullIdentity()
    const [form] = Form.useForm<StaffForm>()
    const [staff, setStaff] = useState<ManagedUser[]>([])
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [search, setSearch] = useState('')
    const [missingAreasOnly, setMissingAreasOnly] = useState(false)
    const [editing, setEditing] = useState<ManagedUser>()
    const [modalOpen, setModalOpen] = useState(false)
    const [formValues, setFormValues] = useState<StaffForm>()
    const [section, setSection] = useState<Section>('details')
    const phone = Form.useWatch('phone', form)
    const role = Form.useWatch('role', form) as UserRole | undefined
    const active = Form.useWatch('active', form) as boolean | undefined
    const phoneCountry = countryFromPhone(phone)
    const providerOptions = providersForCountry(phoneCountry).map((value) => ({ value, label: value }))
    // Directors only add reception admins; operations can't add them (mirrors MANAGEABLE_ROLES in functions/src/index.ts).
    const isDirector = user?.role === USER_ROLES.DIRECTOR
    const canAddFunders = isDirector || user?.role === USER_ROLES.PROJECT_ADMIN
    // Every role this manager's list can show (labels for the table, and the role cards when editing).
    const allRoleOptions = useMemo(() => [
        ...(isDirector ? [] : [
            { value: USER_ROLES.CONSULTANT, label: t('operations.staff.consultant') },
            { value: USER_ROLES.PROJECT_ADMIN, label: t('operations.staff.projectAdmin') },
        ]),
        ...(canAddFunders ? [
            { value: USER_ROLES.ADMIN, label: t('Admin (reception)') },
            { value: USER_ROLES.FUNDER, label: t('Funder') },
        ] : []),
    ], [canAddFunders, isDirector, t])
    // New funders are added from a programme's Funders button, as funder organisations that can follow projects at
    // several implementors. Funders already on the team (one company only) stay editable here.
    const roleOptions = useMemo(
        () => allRoleOptions.filter((option) => option.value !== USER_ROLES.FUNDER || editing?.role === USER_ROLES.FUNDER),
        [allRoleOptions, editing?.role],
    )
    const [programmeOptions, setProgrammeOptions] = useState<Array<{ value: string, label: string }>>([])
    useEffect(() => {
        if (!user?.companyCode) return
        // The company's programmes; assigning is by the whole company's list, not the manager's own assignment.
        void listWorkspacePrograms({ ...user, assignedProgramIds: [] })
            .then((rows) => setProgrammeOptions(rows.map((row) => ({ value: row.id, label: String(row.name) }))))
            .catch(() => setProgrammeOptions([]))
    }, [user])
    const defaultRole = roleOptions[0]?.value || USER_ROLES.CONSULTANT
    const roleLabel = (value: UserRole) => value === USER_ROLES.OPERATIONS ? t('Operations') : allRoleOptions.find((option) => option.value === value)?.label || value
    const roleColor = (value: UserRole) => value === USER_ROLES.OPERATIONS ? 'blue' : 'purple'
    const staffError = (error: unknown, fallbackKey: string) => {
        const code = error instanceof Error ? error.message : ''
        return STAFF_ERRORS[code] ? t(STAFF_ERRORS[code]) : t(fallbackKey)
    }
    const isSelf = (row?: ManagedUser) => Boolean(row && user && row.id === user.uid)

    // How consultants work: company operating hours, and each consultant's areas of support and optional own hours.
    // Nothing that writes these settings is enabled until they have loaded, so an empty draft never replaces them.
    const { settings: workSettings, status: workStatus, retry: retryWork } = useCompanyWorkSettingsState(user?.companyCode)
    // Operating hours and consultant work are for delivery managers, not directors adding reception staff.
    const workAvailable = Boolean(user?.companyCode) && !isDirector
    const workReady = workStatus === 'ready' && workSettings !== null
    const [companyAreas, setCompanyAreas] = useState<string[]>([])
    const [hoursOpen, setHoursOpen] = useState(false)
    // Drafts stay undefined until the manager changes something, so they always start from the loaded settings.
    const [hoursDraft, setHoursDraft] = useState<CompanyCalendar>()
    const [workDraft, setWorkDraft] = useState<WorkDraft>()
    const [savingHours, setSavingHours] = useState(false)

    useEffect(() => {
        if (user?.companyCode) void listCompanyAreasOfSupport(user.companyCode).then(setCompanyAreas).catch(() => setCompanyAreas([]))
    }, [user?.companyCode])

    const savedCalendar: CompanyCalendar = {
        operatingHours: workSettings?.operatingHours ?? [],
        worksPublicHolidays: workSettings?.worksPublicHolidays ?? false,
        closedPeriods: workSettings?.closedPeriods ?? [],
    }
    const calendar = hoursDraft ?? savedCalendar
    const updateCalendar = (patch: Partial<CompanyCalendar>) => setHoursDraft({ ...calendar, ...patch })
    const today = new Date().toISOString().slice(0, 10)
    // Closed periods still to come, for the strip; past ones are dropped when the hours are next saved.
    const upcomingClosures = savedCalendar.closedPeriods.filter((period) => period.to >= today).sort((left, right) => left.from.localeCompare(right.from))

    // Telling clients about a closure: prompted for the next one they haven't been told about (a closed period in the
    // next 30 days, or the next public holiday the company is off for), and straight after a new closed period is saved.
    const [notice, setNotice] = useState<Closure | null>(null)
    const [dismissedPrompts, setDismissedPrompts] = useState<string[]>(() => {
        try { return JSON.parse(localStorage.getItem('smartv2.closurePromptsDismissed') || '[]') as string[] } catch { return [] }
    })
    const notified = (closure: { from: string; to: string }) => Boolean(workSettings?.closureNotices[closureNoticeKey(closure.from, closure.to)])
    const promptFor = (closure: Closure) => !notified(closure) && !dismissedPrompts.includes(closureNoticeKey(closure.from, closure.to))
    const soonLimit = dayjs().add(30, 'day').format('YYYY-MM-DD')
    const periodClosures = upcomingClosures.filter((period) => period.from <= soonLimit).map((period) => describeClosure(savedCalendar, period.from, period.to, period.label))
    const holidayClosure = workReady ? upcomingHolidayClosure(savedCalendar, 14) : null
    // A holiday inside a closed period is covered by that period's notice.
    const holidayCovered = holidayClosure && savedCalendar.closedPeriods.some((period) => period.from <= holidayClosure.from && holidayClosure.from <= period.to)
    const pendingClosure = workReady && canManageWorkSettings(user?.role)
        ? [...periodClosures, ...(holidayClosure && !holidayCovered ? [holidayClosure] : [])].sort((left, right) => left.from.localeCompare(right.from)).find(promptFor) ?? null
        : null
    const dismissPrompt = (closure: Closure) => {
        const next = [...dismissedPrompts, closureNoticeKey(closure.from, closure.to)].slice(-20)
        setDismissedPrompts(next)
        try { localStorage.setItem('smartv2.closurePromptsDismissed', JSON.stringify(next)) } catch { /* private mode */ }
    }
    const work = workDraft ?? savedWork(workSettings, editing?.id)
    const workChanged = workDraft !== undefined && !sameWork(workDraft, savedWork(workSettings, editing?.id))
    const updateWork = (patch: Partial<WorkDraft>) => setWorkDraft({ ...work, ...patch })

    const workLoadError = (
        <div className="staff-load-error">
            <Typography.Text type="secondary">{t("The operating hours couldn't be loaded.")}</Typography.Text>
            <Button size="small" icon={<ReloadOutlined />} onClick={retryWork}>{t('Try again')}</Button>
        </div>
    )

    const hoursSummary = (windows: WorkWindow[]) => {
        const sorted = [...windows].sort((left, right) => DAY_ORDER.indexOf(left.dayOfWeek) - DAY_ORDER.indexOf(right.dayOfWeek))
        const runs: WorkWindow[][] = []
        sorted.forEach((window) => {
            const run = runs[runs.length - 1]
            const previous = run?.[run.length - 1]
            const follows = previous && DAY_ORDER.indexOf(window.dayOfWeek) === DAY_ORDER.indexOf(previous.dayOfWeek) + 1
            if (run && follows && previous.startTime === window.startTime && previous.endTime === window.endTime) run.push(window)
            else runs.push([window])
        })
        return runs.map((run) => {
            const days = run.length > 1
                ? t('{from} to {to}', undefined, { from: t(DAY_SHORT[run[0].dayOfWeek]), to: t(DAY_SHORT[run[run.length - 1].dayOfWeek]) })
                : t(DAY_SHORT[run[0].dayOfWeek])
            return `${days}, ${t('{from} to {to}', undefined, { from: run[0].startTime, to: run[0].endTime })}`
        }).join(' · ')
    }

    const openOperatingHours = () => {
        setHoursDraft(undefined)
        setHoursOpen(true)
    }
    const saveHours = async () => {
        if (!user || !workReady || hoursDraft === undefined) return
        try {
            setSavingHours(true)
            const closedPeriods = hoursDraft.closedPeriods.filter((period) => period.to >= today)
            await saveCompanyCalendar(user, { ...hoursDraft, closedPeriods })
            message.success(t('Working hours saved.'))
            setHoursOpen(false)
            // A closed period that wasn't there before: offer to tell clients straight away.
            const added = closedPeriods.find((period) => !savedCalendar.closedPeriods.some((saved) => saved.from === period.from && saved.to === period.to) && !notified(period))
            if (added) setNotice(describeClosure({ ...hoursDraft, closedPeriods }, added.from, added.to, added.label))
        } catch {
            message.error(t('The operating hours could not be saved.'))
        } finally {
            setSavingHours(false)
        }
    }
    const [savingAcceptance, setSavingAcceptance] = useState(false)
    const saveAcceptance = async (value: boolean) => {
        if (!user || !workReady) return
        try {
            setSavingAcceptance(true)
            await saveRequireConsultantAcceptance(user, value)
            message.success(value ? t('Consultants now accept new work before it starts.') : t('New work now starts without being accepted.'))
        } catch {
            message.error(t('This setting could not be saved.'))
        } finally {
            setSavingAcceptance(false)
        }
    }

    // Untouched access follows the new role silently; custom access is only replaced if the manager says so.
    const changeRole = (next: UserRole) => {
        const current = form.getFieldValue('permissions') as IdentityPermission[] | undefined
        const isDefault = allRoleOptions.some((option) => samePermissions(current, getRolePermissions(option.value)))
        const reset = () => form.setFieldValue('permissions', getRolePermissions(next))
        if (isDefault) {
            reset()
            return
        }
        modal.confirm({
            title: t('Reset access permissions?'),
            content: t('This person has custom access permissions. Reset them to the defaults for {role}, or keep their custom access?', undefined, { role: roleLabel(next) }),
            okText: t('Reset to defaults'),
            cancelText: t('Keep custom access'),
            onOk: reset,
        })
    }

    const load = async () => {
        if (!user) return
        try {
            setLoading(true)
            setStaff(await listOperationsStaff(user))
        } catch {
            message.error(t('operations.staff.loadError'))
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const timeout = window.setTimeout(() => void load(), 0)
        return () => window.clearTimeout(timeout)
    }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

    const missingAreas = (row: ManagedUser) => row.role === USER_ROLES.CONSULTANT && row.status === 'active' && !areasFor(workSettings, row.id).length

    const rows = useMemo(() => {
        const query = search.trim().toLowerCase()
        // The signed-in manager is listed too (other admins see them), pinned first and marked "You".
        return staff.filter((row) => {
            if (missingAreasOnly && !missingAreas(row)) return false
            return [row.name, row.email, roleLabel(row.role), row.phone, ...areasFor(workSettings, row.id)].join(' ').toLowerCase().includes(query)
        }).sort((left, right) => Number(isSelf(right)) - Number(isSelf(left)))
    }, [search, staff, missingAreasOnly, workSettings, allRoleOptions, user]) // eslint-disable-line react-hooks/exhaustive-deps

    const metrics = useMemo(() => ({
        staff: staff.length,
        consultants: staff.filter((row) => row.role === USER_ROLES.CONSULTANT).length,
        projectAdmins: staff.filter((row) => row.role === USER_ROLES.PROJECT_ADMIN).length,
        admins: staff.filter((row) => row.role === USER_ROLES.ADMIN).length,
        missingAreas: staff.filter(missingAreas).length,
    }), [staff, workSettings]) // eslint-disable-line react-hooks/exhaustive-deps

    // Worked out from the live values rather than by asking the form to validate, which raced the modal mounting
    // and left an untouched record looking incomplete. Mirrors the rules on the Details fields.
    const watched = Form.useWatch([], { form, preserve: true }) as Partial<StaffForm> | undefined
    const missingDetails = useMemo(() => {
        if (!watched) return [t('Details')]
        const missing: string[] = []
        if (!watched.role) missing.push(t('common.role'))
        if (!String(watched.name || '').trim()) missing.push(t('common.name'))
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(watched.email || '').trim())) missing.push(t('common.email'))
        if (!PHONE_PATTERN.test(String(watched.phone || ''))) missing.push(t('Phone number'))
        if (!watched.phoneProvider) missing.push(t('Service provider'))
        return missing
    }, [watched, t])
    const detailsValid = missingDetails.length === 0
    const dirty = formChanged(watched || {}, formValues)

    const openModal = (record?: ManagedUser) => {
        setEditing(record)
        setFormValues(record
            ? { name: record.name, email: record.email, role: record.role, phone: record.phone || '', phoneIsWhatsApp: record.phoneIsWhatsApp === true, phoneProvider: record.phoneProvider || undefined, permissions: record.permissions || getRolePermissions(record.role), active: record.status === 'active', assignedProgramIds: record.assignedProgramIds || [] }
            : { name: '', email: '', role: defaultRole, phone: '', phoneIsWhatsApp: false, phoneProvider: undefined, permissions: getRolePermissions(defaultRole), active: true, assignedProgramIds: [] })
        setWorkDraft(undefined)
        setSection('details')
        setModalOpen(true)
    }

    // Editing jumps between sections; adding walks through them in order, so nothing is skipped by accident.
    const showWork = role === USER_ROLES.CONSULTANT
    // Reception admins and funders always get exactly their role's access, so there is no Access step for them.
    const sections: Section[] = ['details', ...(role && FIXED_ACCESS_ROLES.includes(role) ? [] : ['access' as const]), ...(showWork ? ['work' as const] : [])]
    const visibleSection: Section = sections.includes(section) ? section : 'details'
    const stepIndex = sections.indexOf(visibleSection)
    const isLastStep = stepIndex === sections.length - 1
    const sectionLabel: Record<Section, string> = { details: t('Details'), access: t('Access'), work: t('Areas and hours') }
    const panelDirection = (target: Section) => SECTION_ORDER.indexOf(target)

    const [panelFrom, setPanelFrom] = useState<Section>('details')
    const goTo = (target: Section) => {
        setPanelFrom(visibleSection)
        setSection(target)
    }
    const panelClass = `staff-modal-panel ${panelDirection(visibleSection) >= panelDirection(panelFrom) ? 'from-end' : 'from-start'}`

    const canSave = editing ? (dirty || workChanged) && detailsValid : detailsValid

    const save = async (values: StaffForm) => {
        if (!user) return
        const { active, permissions, ...details } = values
        // Role-default access is stored as "no override" (null on update) so later changes to the role's defaults still reach this person.
        const followsRole = samePermissions(permissions, getRolePermissions(values.role))
        const payload: StaffValues = {
            ...details,
            // The sign-in email is fixed once the account exists; createPlatformUser only ever creates new accounts as active.
            email: editing ? editing.email : details.email,
            status: editing && !active ? 'inactive' : 'active',
            permissions: followsRole ? (editing ? null : undefined) : permissions,
        }
        setSaving(true)
        let uid = editing?.id || ''
        try {
            if (editing) {
                if (dirty) await updateOperationsStaff(user, editing.id, payload)
            } else uid = await createOperationsStaff(user, payload)
        } catch (error) {
            message.error(staffError(error, 'operations.staff.saveError'))
            setSaving(false)
            return
        }
        // Areas and hours live in the company's work settings, so they save separately and only when changed.
        if (values.role === USER_ROLES.CONSULTANT && workChanged && workReady && uid) {
            try {
                await saveConsultantWork(user, uid, { areasOfSupport: workDraft.allAreas ? [] : workDraft.areas, allAreas: workDraft.allAreas, hours: workDraft.ownHours ? workDraft.hours : null })
            } catch {
                message.warning(t('Saved, but their areas and hours could not be saved. Try again from Edit.'))
            }
        }
        message.success(t(editing ? 'operations.staff.updated' : 'operations.staff.added'))
        setSaving(false)
        setModalOpen(false)
        await load()
        if (!editing && isSoloDirector) {
            modal.confirm({
                title: t('You have a team now'),
                content: t('Switch to With a team? Staff and structure come back to the menu for everyone, and your account goes back to overseeing the programme. You can change this in Company settings at any time.'),
                okText: t('Switch to With a team'),
                cancelText: t('Keep Just me'),
                onOk: async () => {
                    try {
                        await changeTeamSize('small')
                        message.success(t('Saved. Your account is back to overseeing only.'))
                    } catch {
                        message.error(t('This could not be saved. Try again.'))
                    }
                },
            })
        }
    }

    const setStatus = async (row: ManagedUser, status: ManagedUser['status']) => {
        if (!user) return
        const { id, ...details } = row
        try {
            await updateOperationsStaff(user, id, { ...details, status })
            message.success(t(status === 'active' ? '{name} is active again.' : '{name} has been deactivated.', undefined, { name: row.name || row.email }))
            await load()
        } catch (error) {
            message.error(staffError(error, 'operations.staff.saveError'))
        }
    }

    const remove = async (id: string) => {
        if (!user) return
        try {
            await deleteOperationsStaff(user, id)
            message.success(t('operations.staff.removed'))
            await load()
        } catch (error) {
            message.error(staffError(error, 'operations.staff.removeError'))
        }
    }

    // Deactivating is the everyday way to remove access; deleting removes the sign-in for good, so it names the person and says so.
    const rowMenu = (row: ManagedUser): MenuProps => ({
        items: [
            row.status === 'active'
                ? { key: 'deactivate', icon: <StopOutlined />, label: t('Deactivate') }
                : { key: 'reactivate', icon: <CheckCircleOutlined />, label: t('Reactivate') },
            { type: 'divider' },
            { key: 'delete', icon: <DeleteOutlined />, label: t('common.delete'), danger: true },
        ],
        onClick: ({ key }) => {
            const name = row.name || row.email
            if (key === 'reactivate') void setStatus(row, 'active')
            if (key === 'deactivate') {
                modal.confirm({
                    title: t('Deactivate {name}?', undefined, { name }),
                    content: t('They will not be able to sign in until you reactivate them.'),
                    okText: t('Deactivate'),
                    onOk: () => setStatus(row, 'inactive'),
                })
            }
            if (key === 'delete') {
                modal.confirm({
                    title: t('Delete {name}?', undefined, { name }),
                    content: t("This permanently deletes their sign-in and can't be undone. Deactivate them instead if they might come back."),
                    okText: t('common.delete'),
                    okButtonProps: { danger: true },
                    onOk: () => remove(row.id),
                })
            }
        },
    })

    // Operations accounts are read-only here, their own included: updatePlatformUser and deleteUserAccount only let
    // managers change consultants and project admins (canManageProjectStaff in functions/src/index.ts).
    const rowActions = (row: ManagedUser) => row.role === USER_ROLES.OPERATIONS
        ? (
            <Tooltip title={t('Operations accounts are managed by your system administrator.')}>
                <span className="staff-row-locked" aria-label={t('Read only')}><LockOutlined /></span>
            </Tooltip>
        )
        : (
            <Space size={4} className="staff-row-actions">
                <Tooltip title={t('common.edit')}><Button icon={<EditOutlined />} aria-label={t('common.edit')} onClick={() => openModal(row)} /></Tooltip>
                {!isSelf(row) && (
                    <Dropdown menu={rowMenu(row)} trigger={['click']} placement="bottomRight">
                        <Button icon={<MoreOutlined />} aria-label={t('More actions')} />
                    </Dropdown>
                )}
            </Space>
        )

    const statusTag = (row: ManagedUser) => <Tag color={row.status === 'active' ? 'green' : undefined}>{t(row.status === 'active' ? 'common.active' : 'common.inactive')}</Tag>

    const areasCell = (row: ManagedUser) => {
        if (row.role !== USER_ROLES.CONSULTANT || !workReady) return <Typography.Text type="secondary">—</Typography.Text>
        const areas = areasFor(workSettings, row.id)
        if (!areas.length) return <Typography.Text type="warning">{t('Not set')}</Typography.Text>
        return <Typography.Text>{areas.slice(0, 2).join(', ')}{areas.length > 2 && <Typography.Text type="secondary"> +{areas.length - 2}</Typography.Text>}</Typography.Text>
    }

    const person = (row: ManagedUser) => (
        <div className="staff-person">
            <Avatar size={36} className={row.status === 'active' ? 'is-active' : ''}>{initials(row)}</Avatar>
            <div className="staff-person-text">
                <span className="staff-person-name">
                    <Typography.Text strong ellipsis>{row.name || row.email}</Typography.Text>
                    {isSelf(row) && <Tag variant="filled" className="staff-you-tag">{t('You')}</Tag>}
                </span>
                <Typography.Text type="secondary" ellipsis className="staff-person-meta">
                    {row.email}
                    {row.phone && <> · {row.phone}{row.phoneIsWhatsApp && <WhatsAppOutlined aria-label={t('On WhatsApp')} className="staff-whatsapp" />}</>}
                </Typography.Text>
            </div>
        </div>
    )

    const columns: TableProps<ManagedUser>['columns'] = [
        { title: t('common.name'), key: 'person', render: (_, row) => person(row) },
        { title: t('common.role'), dataIndex: 'role', width: 150, render: (value: UserRole) => <Tag color={roleColor(value)}>{roleLabel(value)}</Tag> },
        { title: t('Areas of support'), key: 'areas', width: 200, responsive: ['lg'], render: (_, row) => areasCell(row) },
        { title: t('common.status'), dataIndex: 'status', width: 110, render: (_, row) => statusTag(row) },
        { title: '', key: 'actions', width: 96, align: 'right', render: (_, row) => rowActions(row) },
    ]

    const renderCard = (row: ManagedUser) => (
        <div className="staff-card">
            <div className="staff-card-head">
                {person(row)}
                {rowActions(row)}
            </div>
            <Space size={[6, 6]} wrap>
                <Tag color={roleColor(row.role)}>{roleLabel(row.role)}</Tag>
                {statusTag(row)}
            </Space>
            {row.role === USER_ROLES.CONSULTANT && <div className="staff-card-areas"><AimOutlined /> {areasCell(row)}</div>}
        </div>
    )

    const isSelfEdit = isSelf(editing)

    const modalFooter = editing
        ? (
            <div className="staff-modal-footer">
                {dirty && !detailsValid && (
                    <Typography.Text type="warning" className="staff-modal-footer-note">
                        {t('Add the missing details to save: {fields}.', undefined, { fields: missingDetails.join(', ') })}
                        {visibleSection !== 'details' && <Button type="link" size="small" onClick={() => goTo('details')}>{t('Go to Details')}</Button>}
                    </Typography.Text>
                )}
                <Button type="primary" loading={saving} disabled={!canSave} onClick={() => form.submit()}>{t('Save changes')}</Button>
            </div>
        )
        : (
            <div className="staff-modal-footer">
                {stepIndex > 0 && <Button icon={<ArrowLeftOutlined />} onClick={() => goTo(sections[stepIndex - 1])}>{t('Back')}</Button>}
                {isLastStep
                    ? <Button type="primary" loading={saving} disabled={!canSave} onClick={() => form.submit()}>{t('operations.staff.add')}</Button>
                    : <Button type="primary" icon={<ArrowRightOutlined />} iconPlacement="end" disabled={visibleSection === 'details' && !detailsValid} onClick={() => goTo(sections[stepIndex + 1])}>{t('Next')}</Button>}
            </div>
        )

    return (
        <DashboardPage className="staff-page">
            {isDirector ? (
                <Row gutter={[16, 16]} className="dashboard-metrics-row">
                    <Col xs={12} lg={6}><DashboardMetricCard icon={<TeamOutlined />} label={t('Reception admins')} value={metrics.admins} /></Col>
                </Row>
            ) : (
                <Row gutter={[16, 16]} className="dashboard-metrics-row">
                    <Col xs={12} lg={6}><DashboardMetricCard icon={<TeamOutlined />} label={t('operations.staff.members')} value={metrics.staff} /></Col>
                    <Col xs={12} lg={6}><DashboardMetricCard icon={<TeamOutlined />} label={t('operations.staff.consultants')} value={metrics.consultants} /></Col>
                    <Col xs={12} lg={6}><DashboardMetricCard icon={<UserSwitchOutlined />} label={t('operations.staff.projectAdmins')} value={metrics.projectAdmins} /></Col>
                    <Col xs={12} lg={6}>
                        <DashboardMetricCard
                            icon={<AimOutlined />}
                            label={t('Areas not set')}
                            hint={t('Active consultants with no areas of support')}
                            value={workReady ? metrics.missingAreas : '—'}
                            loading={workAvailable && workStatus === 'loading'}
                            active={missingAreasOnly}
                            // Nothing to filter to at 0; still clickable while the filter is on, so it can be turned off.
                            onClick={workReady && (metrics.missingAreas > 0 || missingAreasOnly) ? () => setMissingAreasOnly((current) => !current) : undefined}
                        />
                    </Col>
                </Row>
            )}
            <FilterBar
                compact
                primary={<Input prefix={<SearchOutlined />} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('Search name, email, role, area or phone')} allowClear />}
                actions={<><Tooltip title={t('common.refresh')}><Button icon={<ReloadOutlined />} aria-label={t('common.refresh')} onClick={() => void load()} loading={loading} className="staff-refresh" /></Tooltip><Button type="primary" icon={<PlusOutlined />} onClick={() => openModal()}>{t('operations.staff.add')}</Button></>}
            />
            {pendingClosure && (
                <div className="closure-prompt" role="status">
                    <NotificationOutlined aria-hidden />
                    <span className="closure-prompt-text">
                        <strong>
                            {pendingClosure.reason
                                ? t('{reason}: closed {range}', undefined, { reason: pendingClosure.reason, range: closureRange(pendingClosure) })
                                : pendingClosure.holidays.length
                                    ? t('{holiday}: closed {range}', undefined, { holiday: pendingClosure.holidays.map((name) => t(name)).join(', '), range: closureRange(pendingClosure) })
                                    : t('Closed {range}', undefined, { range: closureRange(pendingClosure) })}
                        </strong>
                        <Typography.Text type="secondary">{t("Your clients haven't been told yet. We've drafted a message you can check and send.")}</Typography.Text>
                    </span>
                    <Button type="primary" icon={<SendOutlined />} onClick={() => setNotice(pendingClosure)}>{t('Tell clients')}</Button>
                    <Button type="text" icon={<CloseOutlined />} onClick={() => dismissPrompt(pendingClosure)} aria-label={t('Dismiss')} />
                </div>
            )}
            {workAvailable && (
                <div className="staff-hours-strip">
                    <ClockCircleOutlined aria-hidden />
                    <span className="staff-hours-label">{t('Operating hours')}</span>
                    <span className="staff-hours-value">
                        {workStatus === 'error'
                            ? workLoadError
                            : !workReady ? <Skeleton.Input active size="small" /> : (
                                <span className="staff-hours-lines">
                                    <span>{workSettings.operatingHours.length ? hoursSummary(workSettings.operatingHours) : <Typography.Text type="secondary">{t('Not set yet: Monday to Friday is assumed')}</Typography.Text>}</span>
                                    <Typography.Text type="secondary" className="staff-hours-hint">
                                        {[
                                            workSettings.worksPublicHolidays ? t('Works public holidays') : t('Closed on public holidays'),
                                            ...upcomingClosures.slice(0, 2).map((period) => t('Closed {from} to {to}', undefined, { from: dayjs(period.from).format('D MMM'), to: dayjs(period.to).format('D MMM') }) + (period.label ? ` (${period.label})` : '')),
                                        ].join(' · ')}
                                    </Typography.Text>
                                </span>
                            )}
                    </span>
                    <Button onClick={openOperatingHours} disabled={!workReady}>{t('Edit hours')}</Button>
                </div>
            )}
            {workAvailable && (
                <div className="staff-hours-strip">
                    <CheckCircleOutlined aria-hidden />
                    <span className="staff-hours-value">
                        <span className="staff-hours-label">{t('Consultants accept new work before it starts')}</span>
                        <Typography.Text type="secondary" className="staff-hours-hint">{t('When off, work you assign to your company’s consultants starts straight away. Freelance consultants always accept, and work you assign to yourself never needs accepting.')}</Typography.Text>
                    </span>
                    <Switch
                        checked={!!workSettings?.requireConsultantAcceptance}
                        disabled={!workReady}
                        loading={savingAcceptance}
                        onChange={(value) => void saveAcceptance(value)}
                        aria-label={t('Consultants accept new work before it starts')}
                    />
                </div>
            )}
            {missingAreasOnly && (
                <div className="staff-filter-note">
                    <Typography.Text type="secondary">{t('Showing active consultants with no areas of support.')}</Typography.Text>
                    <Button type="link" size="small" onClick={() => setMissingAreasOnly(false)}>{t('Show everyone')}</Button>
                </div>
            )}
            <Card>
                <ResponsiveDataView rowKey="id" rows={rows} columns={columns} loading={loading} emptyText={t('operations.staff.empty')} renderCard={renderCard} />
            </Card>

            <ResponsiveModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editing ? t('Edit {name}', undefined, { name: editing.name || editing.email }) : t('operations.staff.add')}
                width={600}
                centered
                className="staff-modal"
                footer={modalFooter}
            >
                <Form
                    form={form}
                    layout="vertical"
                    initialValues={formValues}
                    onFinish={(values) => void save(values)}
                    onFinishFailed={() => goTo('details')}
                >
                    {editing
                        ? <Segmented block value={visibleSection} onChange={(value) => goTo(value as Section)} options={sections.map((value) => ({ value, label: sectionLabel[value] }))} className="staff-modal-sections" />
                        : (
                            <ol className="staff-modal-steps" aria-label={t('Steps')}>
                                {sections.map((value, index) => (
                                    <li key={value} className={index === stepIndex ? 'is-current' : index < stepIndex ? 'is-done' : ''} aria-current={index === stepIndex ? 'step' : undefined}>
                                        <span className="staff-modal-step-index">{index < stepIndex ? <CheckCircleOutlined /> : index + 1}</span>
                                        <span>{sectionLabel[value]}</span>
                                    </li>
                                ))}
                            </ol>
                        )}
                    {/* Every panel stays mounted so the form keeps all its fields; only the current one is shown. */}
                    <div className={visibleSection === 'details' ? panelClass : 'staff-modal-panel-hidden'}>
                        <Form.Item name="role" label={t('common.role')} rules={[{ required: true }]} extra={isSelfEdit ? t("You can't change your own role.") : undefined}>
                            <RoleCards options={roleOptions} disabled={isSelfEdit} onChange={changeRole} />
                        </Form.Item>
                        {!editing && canAddFunders && (
                            <Alert
                                type="info"
                                showIcon
                                style={{ marginBottom: 16 }}
                                message={t('Adding a funder?')}
                                description={t('Open the programme they fund and use its Funders button. They accept the link, and one sign-in then covers every implementor they fund.')}
                            />
                        )}
                        <Row gutter={12}>
                            <Col xs={24} md={12}><Form.Item name="name" label={t('common.name')} rules={[{ required: true }]}><Input /></Form.Item></Col>
                            <Col xs={24} md={12}><Form.Item name="email" label={t('common.email')} rules={[{ required: true }, { type: 'email' }]} tooltip={editing ? t("The sign-in email can't be changed here.") : undefined}><Input disabled={Boolean(editing)} /></Form.Item></Col>
                        </Row>
                        {role && PROGRAMME_SCOPED_ROLES.includes(role) && (
                            <Form.Item
                                name="assignedProgramIds"
                                label={role === USER_ROLES.FUNDER ? t('Programmes they fund') : t('Programmes')}
                                extra={t('Leave empty for all programmes.')}
                            >
                                <Select mode="multiple" allowClear placeholder={t('All programmes')} options={programmeOptions} optionFilterProp="label" />
                            </Form.Item>
                        )}
                        <Row gutter={12}>
                            <Col xs={24} md={12}>
                                <Form.Item name="phone" label={t('Phone number')} extra={phoneCountry ? `${t('Country')}: ${phoneCountry}` : undefined} rules={[{ required: true, message: t('Phone number is required.') }, { pattern: PHONE_PATTERN, message: t('Enter a valid phone number, including the country code.') }]}>
                                    <Input placeholder={t('Include country code, e.g. +27...')} onChange={(event) => {
                                        const provider = form.getFieldValue('phoneProvider')
                                        if (provider && !providersForCountry(countryFromPhone(event.target.value)).includes(provider)) form.setFieldValue('phoneProvider', undefined)
                                    }} />
                                </Form.Item>
                            </Col>
                            <Col xs={24} md={12}>
                                <Form.Item name="phoneProvider" label={t('Service provider')} rules={[{ required: true, message: t('Select the service provider for this phone number.') }]}>
                                    <Select allowClear placeholder={t('Select provider')} options={providerOptions} />
                                </Form.Item>
                            </Col>
                        </Row>
                        {/* Settings-style rows: the whole row is the label, so tapping anywhere on it flips the switch. */}
                        <div className="staff-toggle-list">
                            <label className="staff-toggle">
                                <WhatsAppOutlined className="staff-toggle-icon is-whatsapp" aria-hidden />
                                <span className="staff-toggle-text">
                                    <strong>{t('On WhatsApp')}</strong>
                                    <small>{t('Gets updates and reminders on WhatsApp at this number.')}</small>
                                </span>
                                <Form.Item name="phoneIsWhatsApp" valuePropName="checked" noStyle><Switch /></Form.Item>
                            </label>
                            {editing && (
                                <label className={`staff-toggle${isSelfEdit ? ' is-disabled' : ''}`}>
                                    <CheckCircleOutlined className={`staff-toggle-icon${active ? ' is-active' : ''}`} aria-hidden />
                                    <span className="staff-toggle-text">
                                        <strong>{t('common.active')}</strong>
                                        <small>{isSelfEdit ? t("You can't deactivate your own account.") : active ? t('Can sign in and use the workspace.') : t("Can't sign in until reactivated.")}</small>
                                    </span>
                                    <Form.Item name="active" valuePropName="checked" noStyle><Switch disabled={isSelfEdit} /></Form.Item>
                                </label>
                            )}
                        </div>
                    </div>
                    <div className={visibleSection === 'access' ? panelClass : 'staff-modal-panel-hidden'}>
                        <Form.Item name="permissions" label={t('permissions.featureAccess')} extra={isSelfEdit ? t("You can't change your own access. Ask another manager on your team.") : undefined}><FeaturePermissionsField disabled={isSelfEdit} /></Form.Item>
                    </div>
                    {visibleSection === 'work' && (
                        <div className={panelClass} key="work">
                            {!workAvailable
                                ? <Typography.Text type="secondary">{t("Your profile has no company, so areas and hours can't be set.")}</Typography.Text>
                                : workStatus === 'error'
                                    ? workLoadError
                                    : !workReady
                                        ? <Skeleton active paragraph={{ rows: 4 }} />
                                        : (
                                            <>
                                                <Form.Item label={t('Areas of support')} extra={companyAreas.length ? t('They only pick up interventions in these areas, and are listed first when assigning them. Choose All areas to let them take any.') : t('Your interventions have no areas of support yet. Add them when setting up interventions.')}>
                                                    <Select
                                                        mode="multiple"
                                                        allowClear
                                                        value={work.allAreas ? [ALL_AREAS] : work.areas}
                                                        placeholder={t('Choose areas')}
                                                        options={[{ value: ALL_AREAS, label: t('All areas') }, ...companyAreas.map((area) => ({ value: area, label: area }))]}
                                                        // All areas and specific areas don't mix: picking one clears the other.
                                                        onChange={(next: string[]) => {
                                                            const picksAll = next.includes(ALL_AREAS)
                                                            if (picksAll && !work.allAreas) updateWork({ allAreas: true, areas: [] })
                                                            else updateWork({ allAreas: false, areas: next.filter((area) => area !== ALL_AREAS) })
                                                        }}
                                                    />
                                                </Form.Item>
                                                <Form.Item label={t('Working hours')}>
                                                    <Segmented
                                                        value={work.ownHours ? 'own' : 'company'}
                                                        onChange={(value) => updateWork({ ownHours: value === 'own', hours: value === 'own' && !work.hours.length ? workSettings.operatingHours : work.hours })}
                                                        options={[{ value: 'company', label: t('Company hours') }, { value: 'own', label: t('Own hours') }]}
                                                    />
                                                </Form.Item>
                                                {work.ownHours
                                                    ? <WeekHoursEditor value={work.hours} onChange={(hours) => updateWork({ hours })} />
                                                    : <Typography.Text type="secondary">{workSettings.operatingHours.length ? `${t('Works the company’s operating hours.')} ${hoursSummary(workSettings.operatingHours)}` : t('No company operating hours are set yet.')}</Typography.Text>}
                                            </>
                                        )}
                        </div>
                    )}
                </Form>
            </ResponsiveModal>

            <ResponsiveModal
                open={hoursOpen}
                onClose={() => setHoursOpen(false)}
                title={t('Working hours and days off')}
                width={520}
                centered
                footer={<div className="staff-modal-footer"><Button type="primary" loading={savingHours} disabled={!workReady || hoursDraft === undefined} onClick={() => void saveHours()}>{t('Save')}</Button></div>}
            >
                <Typography.Paragraph type="secondary">{t('The hours your consultants work, unless you give one of them their own. Appointments booked outside them show a warning.')}</Typography.Paragraph>
                {workStatus === 'error' ? workLoadError : workReady ? (
                    <>
                        <WeekHoursEditor value={calendar.operatingHours} onChange={(operatingHours) => updateCalendar({ operatingHours })} />
                        <CompanyClosuresEditor worksPublicHolidays={calendar.worksPublicHolidays} closedPeriods={calendar.closedPeriods} onChange={updateCalendar} />
                        <Typography.Text type="secondary" className="week-hours-note">{t('Digests, reminders and WhatsApp check-backs go out once you open on a working day, never on days you are closed.')}</Typography.Text>
                    </>
                ) : <Skeleton active paragraph={{ rows: 5 }} />}
            </ResponsiveModal>
            <ClosureNoticeSheet
                closure={notice}
                sentBefore={notice ? workSettings?.closureNotices[closureNoticeKey(notice.from, notice.to)] : undefined}
                onClose={() => setNotice(null)}
            />
        </DashboardPage>
    )
}
