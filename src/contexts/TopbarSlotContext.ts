import { createContext } from 'react'

/** The element in the system topbar that pages can render their own controls into (see TopbarSlot). */
export const TopbarSlotContext = createContext<HTMLElement | null>(null)
