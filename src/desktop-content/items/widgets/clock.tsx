import { useEffect, useState } from "react"
import { defineDesktopWidget } from "../../../desktop-ui"

/** The current time, updated at the start of every minute. */
function useMinuteClock() {
    const [now, setNow] = useState(() => new Date())

    useEffect(() => {
        let timer: number
        const schedule = () => {
            timer = window.setTimeout(
                () => {
                    setNow(new Date())
                    schedule()
                },
                60_000 - (Date.now() % 60_000)
            )
        }
        schedule()
        return () => window.clearTimeout(timer)
    }, [])

    return now
}

function ClockWidget() {
    const now = useMinuteClock()
    const parts = new Intl.DateTimeFormat([], { hour: "numeric", minute: "2-digit" }).formatToParts(now)
    const time = parts
        .filter((part) => part.type !== "dayPeriod")
        .map((part) => part.value)
        .join("")
        .trim()
    const period = parts.find((part) => part.type === "dayPeriod")?.value

    return (
        <div className="h-full grid content-center gap-1.5">
            <time
                className="flex items-baseline gap-1 leading-none tabular-nums"
                dateTime={now.toISOString()}
                style={{ fontFamily: "var(--desktop-font-display)" }}
            >
                <span className="text-[34px] font-semibold">{time}</span>
                {period && <span className="text-[13px] font-semibold">{period}</span>}
            </time>
            <span className="text-desk-muted">
                {now.toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}
            </span>
        </div>
    )
}

export const desktopWidget = defineDesktopWidget({
    id: "clock",
    title: "Clock",
    size: "small",
    component: ClockWidget,
    order: 10,
})
