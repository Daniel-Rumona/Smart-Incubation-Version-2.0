/*
 * One loading screen from first paint until the app is ready, however many loaders take turns showing it.
 *
 * index.html paints a splash (#app-boot-loader) before any script runs. When a LoadingOverlay mounts, it takes the
 * splash's place and carries its animation on from where it is; when it unmounts, a copy stays on screen for a moment
 * in case the next loader takes over (signing in, then checking agreements, then loading the workspace), so the three
 * read as one screen. When nothing takes over, the copy fades out over the page, but only once it has been visible
 * long enough not to flash. Loaders that would be gone within a moment never appear at all.
 * The timings match the CSS in index.html.
 */

/** A loader that wasn't already on screen appears only after this, so quick loads never show one. */
const APPEAR_DELAY = 300
/** The splash in index.html appears after this (its --loader-base). */
const BOOT_DELAY = 250
/** Once visible, a loader stays at least this long, so it never flickers. */
const MIN_VISIBLE = 500
const FADE_OUT = 280
/** How long a leaving loader waits for the next one to take over. */
const HANDOVER = 80

type Sequence = { start: number; base: number }

declare global {
    interface Window { __appLoaderBootAt?: number }
}

let sequence: Sequence | null = null
let leaving: { node: HTMLElement; timer: number } | null = null

const bootSplash = () => document.getElementById('app-boot-loader')

const timing = (node: HTMLElement, current: Sequence) => {
    node.style.setProperty('--loader-base', `${current.base}ms`)
    // The animations started at `start`: an element added now runs them that much later, so pull them back.
    node.style.setProperty('--loader-shift', `${-(performance.now() - current.start)}ms`)
}

const fadeOut = (node: HTMLElement, current: Sequence) => {
    const visibleAt = current.start + current.base
    const now = performance.now()
    if (now < visibleAt) {
        node.remove()
        return
    }
    window.setTimeout(() => {
        node.classList.add('is-leaving')
        window.setTimeout(() => node.remove(), FADE_OUT)
    }, Math.max(0, visibleAt + MIN_VISIBLE - now))
}

/**
 * A loader mounted: it carries on the screen already showing (the splash, or the loader that just left), or starts
 * a new one. Sets its animation timing and returns when the screen started, for "still working" messages.
 */
export const joinAppLoader = (node: HTMLElement) => {
    if (leaving) {
        window.clearTimeout(leaving.timer)
        leaving.node.remove()
        leaving = null
    }
    if (!sequence) {
        const boot = bootSplash()
        sequence = boot ? { start: window.__appLoaderBootAt ?? 0, base: BOOT_DELAY } : { start: performance.now(), base: APPEAR_DELAY }
        boot?.remove()
    }
    timing(node, sequence)
    return sequence.start
}

/** A loader unmounted: keep a copy up for the next one to take over, or fade it out. */
export const leaveAppLoader = (node: HTMLElement) => {
    const current = sequence
    if (!current) return
    const copy = node.cloneNode(true) as HTMLElement
    copy.removeAttribute('role')
    copy.removeAttribute('aria-live')
    copy.setAttribute('aria-hidden', 'true')
    timing(copy, current)
    document.body.appendChild(copy)
    leaving = {
        node: copy,
        timer: window.setTimeout(() => {
            leaving = null
            sequence = null
            fadeOut(copy, current)
        }, HANDOVER),
    }
}

/** The app rendered without a loader (a public page, say): let the splash go. */
export const releaseBootSplash = () => {
    const boot = bootSplash()
    if (!boot || sequence) return
    boot.removeAttribute('id')
    fadeOut(boot, { start: window.__appLoaderBootAt ?? 0, base: BOOT_DELAY })
}
