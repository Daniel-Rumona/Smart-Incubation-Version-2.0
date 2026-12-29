import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { tr } from '@/providers/LanguageProvider'
import { joinAppLoader, leaveAppLoader, releaseBootSplash } from '@/utils/appLoader'

/** After this long, say it's still working; after the second, offer to try again. */
const SLOW_AFTER = 8000
const STUCK_AFTER = 20000

/**
 * The app's loading screen while it starts: the sprout grows once, then sways, on the page's own background. It takes
 * over the splash index.html painted and hands over to the next loader without a jump (src/utils/appLoader.ts); the
 * styles live in index.html so the first frame has them. `tip` says what is happening now.
 */
export const LoadingOverlay = ({ tip = 'Loading...' }: { tip?: string }) => {
    const ref = useRef<HTMLDivElement>(null)
    const [stage, setStage] = useState<'normal' | 'slow' | 'stuck'>('normal')

    useLayoutEffect(() => {
        const node = ref.current
        if (!node) return
        const startedAt = joinAppLoader(node)
        const since = performance.now() - startedAt
        const timers = [
            window.setTimeout(() => setStage('slow'), Math.max(0, SLOW_AFTER - since)),
            window.setTimeout(() => setStage('stuck'), Math.max(0, STUCK_AFTER - since)),
        ]
        return () => {
            timers.forEach((timer) => window.clearTimeout(timer))
            leaveAppLoader(node)
        }
    }, [])

    return (
        <div ref={ref} className="app-loader" role="status" aria-live="polite" aria-busy="true">
            <div className="app-loader-inner">
                <svg className="app-loader-mark" viewBox="0 0 160 160" aria-hidden="true">
                    <defs>
                        <linearGradient id="app-loader-dome" x1="25" y1="22" x2="136" y2="140" gradientUnits="userSpaceOnUse"><stop stopColor="#8b5cf6" /><stop offset="1" stopColor="#3b82f6" /></linearGradient>
                        <linearGradient id="app-loader-leaf" x1="58" y1="68" x2="107" y2="104" gradientUnits="userSpaceOnUse"><stop stopColor="#34d399" /><stop offset="1" stopColor="#16a34a" /></linearGradient>
                    </defs>
                    <circle className="app-loader-orbit" cx="80" cy="80" r="65" />
                    <circle className="app-loader-dot" cx="80" cy="15" r="5" />
                    <path className="app-loader-dome" d="M35 116V74a45 45 0 0 1 90 0v42" />
                    <path className="app-loader-ground" d="M28 116h104" />
                    <g className="app-loader-plant">
                        <path className="app-loader-stem" d="M80 115V78" />
                        <path className="app-loader-leaf app-loader-leaf-left" d="M79 96c-17 0-25-9-25-24 16 0 25 8 25 24Z" />
                        <path className="app-loader-leaf app-loader-leaf-right" d="M81 85c1-16 10-24 27-24 0 16-10 24-27 24Z" />
                    </g>
                    <circle className="app-loader-seed" cx="80" cy="116" r="8" />
                    <path className="app-loader-shine" d="M51 70a31 31 0 0 1 12-22" />
                </svg>
                <div className="app-loader-copy">
                    <strong key={tip}>{tip}</strong>
                    <span>{stage === 'normal' ? tr('Preparing your workspace') : tr('Still working on it…')}</span>
                    {stage === 'stuck' && (
                        <Button className="app-loader-retry" icon={<ReloadOutlined />} onClick={() => window.location.reload()}>{tr('Try again')}</Button>
                    )}
                </div>
            </div>
        </div>
    )
}

/**
 * Rendered last in main.tsx: if no LoadingOverlay took over index.html's splash on the first render (a public page),
 * lets it fade out. Effects run after the rest of the tree has rendered, so an overlay has already taken it by then.
 */
export const BootSplashRelease = () => {
    useEffect(() => { releaseBootSplash() }, [])
    return null
}
