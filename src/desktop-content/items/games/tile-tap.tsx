import { useMemo, useState } from "react"
import { defineDesktopApp } from "../../../desktop-ui"

const tiles = Array.from({ length: 16 }, (_, index) => index)

function TileTapGame() {
    const [target, setTarget] = useState(0)
    const [score, setScore] = useState(0)
    const [misses, setMisses] = useState(0)

    const nextTarget = useMemo(() => Math.floor(Math.random() * tiles.length), [score, misses])

    return (
        <div className="min-h-full p-5 grid gap-4 content-start">
            <header className="flex items-center justify-between gap-3">
                <div>
                    <h1 className="m-0 text-[22px]">Tile Tap</h1>
                    <p className="m-0 text-desk-muted">Tap the highlighted tile.</p>
                </div>
                <div className="flex gap-2 text-[13px]">
                    <strong>Score {score}</strong>
                    <span className="text-desk-muted">Misses {misses}</span>
                </div>
            </header>
            <div className="grid grid-cols-4 gap-2 max-w-[360px]">
                {tiles.map((tile) => {
                    const active = tile === target
                    return (
                        <button
                            className={
                                active
                                    ? "aspect-square rounded-desk border border-desk-accent bg-desk-accent-soft text-[20px] font-bold"
                                    : "aspect-square rounded-desk border border-desk-border bg-desk-bg-soft text-[20px] font-bold"
                            }
                            key={tile}
                            onClick={() => {
                                if (active) {
                                    setScore((value) => value + 1)
                                } else {
                                    setMisses((value) => value + 1)
                                }
                                setTarget(nextTarget)
                            }}
                            type="button"
                        >
                            {active ? "●" : ""}
                        </button>
                    )
                })}
            </div>
            <button className="desktop-ui__button w-fit" type="button" onClick={() => setScore(0)}>
                Reset score
            </button>
        </div>
    )
}

export const desktopApp = defineDesktopApp({
    id: "tile-tap",
    name: "Tile Tap",
    icon: "game",
    component: TileTapGame,
    defaultSize: { width: 460, height: 560 },
    minSize: { width: 360, height: 420 },
    showOnDesktop: true,
    singleInstance: true,
    order: 40,
})
