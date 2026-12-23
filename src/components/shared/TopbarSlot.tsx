import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { TopbarSlotContext } from '@/contexts/TopbarSlotContext'

/**
 * Renders its children in the system topbar, beside the account actions.
 * Outside the system layout (no slot) it renders nothing.
 */
export const TopbarSlot = ({ children }: { children: ReactNode }) => {
    const slot = useContext(TopbarSlotContext)
    return slot ? createPortal(children, slot) : null
}
