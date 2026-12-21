import { useEffect, useState } from "react"
import { DesktopIconView, defineDesktopWidget } from "../../../desktop-ui"

const durations = { focus: 25 * 60, break: 5 * 60 }
type Mode = keyof typeof durations

function formatSeconds(seconds: number) {
    const minutes = Math.floor(seconds / 60)
    return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`
}

/** A solo focus timer: 25 minutes of focus, then a 5 minute break. Pairing happens on pairmodoro.com. */
function FocusWidget() {
    const [mode, setMode] = useState<Mode>("focus")
    const [remaining, setRemaining] = useState(durations.focus)
    const [endsAt, setEndsAt] = useState<number>()
    const running = endsAt !== undefined

    useEffect(() => {
        if (endsAt === undefined) return
        const tick = () => {
            const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000))
            setRemaining(left)
            if (left > 0) return
            const next: Mode = mode === "focus" ? "break" : "focus"
            setMode(next)
            setRemaining(durations[next])
            setEndsAt(undefined)
        }
        tick()
        const timer = window.setInterval(tick, 1000)
        return () => window.clearInterval(timer)
    }, [endsAt, mode])

    const toggle = () => {
        if (endsAt === undefined) {
            setEndsAt(Date.now() + remaining * 1000)
            return
        }
        setRemaining(Math.max(0, Math.round((endsAt - Date.now()) / 1000)))
        setEndsAt(undefined)
    }

    const reset = () => {
        setEndsAt(undefined)
        setRemaining(durations[mode])
    }

    const progress = Math.round((1 - remaining / durations[mode]) * 100)
    const label = mode === "focus" ? "Focus" : "Break"

    return (
        <div className="h-full grid content-center gap-2">
            <strong
                className="text-[30px] leading-none tabular-nums"
                style={{ fontFamily: "var(--desktop-font-display)" }}
            >
                {formatSeconds(remaining)}
            </strong>
            <div className="flex items-center gap-2">
                <div
                    aria-label={`${label} progress`}
                    aria-valuemax={100}
                    aria-valuemin={0}
                    aria-valuenow={progress}
                    className="h-1.5 flex-1 overflow-hidden rounded-desk border border-desk-border bg-desk-bg-soft"
                    role="progressbar"
                >
                    <div className="h-full bg-desk-accent" style={{ width: `${progress}%` }} />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-desk-muted">{label}</span>
            </div>
            <div className="flex gap-1.5">
                <button className="desktop-ui__button flex-1" onClick={toggle} type="button">
                    {running ? "Pause" : "Start"}
                </button>
                <button
                    aria-label="Reset timer"
                    className="desktop-ui__button desktop-ui__icon-button"
                    onClick={reset}
                    type="button"
                >
                    <DesktopIconView icon="refresh" size={14} variant="inline" />
                </button>
            </div>
        </div>
    )
}

export const desktopWidget = defineDesktopWidget({
    id: "focus",
    title: "Timer",
    size: "small",
    component: FocusWidget,
    action: { label: "Pair up", onSelect: (desktop) => desktop.openFile("desktop-pairmodoro") },
    order: 20,
})
