import type { CSSProperties } from "react"
import { defineDesktopApp, useDesktop, type DesktopWallpaper } from "../../../desktop-ui"
import fjordLakeWallpaper from "../../../desktop-ui/assets/wallpapers/fjord-lake.jpg"
import mistyValleyWallpaper from "../../../desktop-ui/assets/wallpapers/misty-valley.jpg"
import monoMountainWallpaper from "../../../desktop-ui/assets/wallpapers/mono-mountain.jpg"
import winterRiverWallpaper from "../../../desktop-ui/assets/wallpapers/winter-river.jpg"

const wallpapers: Array<{
    id: DesktopWallpaper
    name: string
    description: string
    preview: CSSProperties
}> = [
    {
        id: "aurora",
        name: "Aurora",
        description: "Soft desktop wash with a subtle grid.",
        preview: {
            background:
                "linear-gradient(135deg, rgba(255,255,252,.84), rgba(224,234,229,.84)), repeating-linear-gradient(0deg, rgba(37,40,34,.045) 0 1px, transparent 1px 16px), repeating-linear-gradient(90deg, rgba(37,40,34,.04) 0 1px, transparent 1px 16px)",
        },
    },
    {
        id: "grid",
        name: "Grid",
        description: "Clean alignment grid for a more technical desktop.",
        preview: {
            backgroundColor: "#e9ece7",
            backgroundImage:
                "linear-gradient(rgba(42,46,38,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(42,46,38,.18) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
        },
    },
    {
        id: "solid",
        name: "Solid",
        description: "Quiet flat background.",
        preview: {
            background: "#e9ece7",
        },
    },
    {
        id: "sunset",
        name: "Sunset",
        description: "Warm gradient with soft color blooms.",
        preview: {
            background:
                "radial-gradient(circle at 18% 18%, rgba(251,191,36,.48), transparent 28%), radial-gradient(circle at 82% 22%, rgba(244,114,182,.34), transparent 30%), linear-gradient(135deg, #fff7ed 0%, #fde68a 42%, #c7d2fe 100%)",
        },
    },
    {
        id: "midnight",
        name: "Midnight",
        description: "Darker glassy blue workspace.",
        preview: {
            background:
                "radial-gradient(circle at 22% 16%, rgba(94,234,212,.24), transparent 24%), radial-gradient(circle at 82% 72%, rgba(96,165,250,.24), transparent 32%), linear-gradient(135deg, #0b1120, #111827 52%, #172554)",
        },
    },
    {
        id: "misty-valley",
        name: "Misty Valley",
        description: "Foggy green valley cropped for desktop screens.",
        preview: {
            backgroundImage: `url(${mistyValleyWallpaper})`,
            backgroundPosition: "center 46%",
            backgroundSize: "cover",
        },
    },
    {
        id: "winter-river",
        name: "Winter River",
        description: "Snowy forest river with a calm horizontal composition.",
        preview: {
            backgroundImage: `url(${winterRiverWallpaper})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
        },
    },
    {
        id: "fjord-lake",
        name: "Fjord Lake",
        description: "Cold lake and mountain scene for a classic desktop feel.",
        preview: {
            backgroundImage: `url(${fjordLakeWallpaper})`,
            backgroundPosition: "center",
            backgroundSize: "cover",
        },
    },
    {
        id: "mono-mountain",
        name: "Mono Mountain",
        description: "Grayscale mountain wallpaper with minimal contrast.",
        preview: {
            backgroundImage: `url(${monoMountainWallpaper})`,
            backgroundPosition: "center 48%",
            backgroundSize: "cover",
        },
    },
]

function SettingsApp() {
    const { settings, setTheme, setWallpaper, theme, wallpaper, windows } = useDesktop()
    const activeWindows = windows.filter((window) => window.status !== "closing")

    return (
        <div className="min-h-full bg-desk-panel-strong text-desk-text select-text">
            <div className="grid gap-5 p-5">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-desk-border pb-4">
                    <div>
                        <h1 className="m-0 text-[22px]">Settings</h1>
                        <p className="m-0 mt-1 text-desk-muted">Desktop preferences for {settings.title}.</p>
                    </div>
                    <div className="rounded-desk border border-desk-border bg-desk-bg-soft px-3 py-2 text-[12px]">
                        {activeWindows.length} active {activeWindows.length === 1 ? "window" : "windows"}
                    </div>
                </header>

                <section className="grid gap-3">
                    <div>
                        <h2 className="m-0 text-[15px]">Appearance</h2>
                        <p className="m-0 mt-1 text-[12.5px] text-desk-muted">
                            Theme and wallpaper are persisted locally.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {(["light", "dark"] as const).map((candidate) => (
                            <button
                                aria-pressed={theme === candidate}
                                className={
                                    theme === candidate
                                        ? "desktop-ui__button border-desk-accent bg-desk-accent-soft"
                                        : "desktop-ui__button"
                                }
                                key={candidate}
                                onClick={() => setTheme(candidate)}
                                type="button"
                            >
                                {candidate[0].toUpperCase() + candidate.slice(1)}
                            </button>
                        ))}
                    </div>
                </section>

                <section className="grid gap-3">
                    <h2 className="m-0 text-[15px]">Wallpaper</h2>
                    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                        {wallpapers.map((candidate) => (
                            <button
                                aria-pressed={wallpaper === candidate.id}
                                className={
                                    wallpaper === candidate.id
                                        ? "grid gap-2 rounded-desk border border-desk-accent bg-desk-accent-soft p-2 text-left"
                                        : "grid gap-2 rounded-desk border border-desk-border bg-desk-bg-soft p-2 text-left hover:border-desk-border-strong"
                                }
                                key={candidate.id}
                                onClick={() => setWallpaper(candidate.id)}
                                type="button"
                            >
                                <span
                                    className="block h-[92px] rounded-md border border-desk-border"
                                    style={candidate.preview}
                                />
                                <span className="grid gap-0.5">
                                    <strong>{candidate.name}</strong>
                                    <span className="text-[12px] text-desk-muted">{candidate.description}</span>
                                </span>
                            </button>
                        ))}
                    </div>
                </section>

                <section className="grid gap-2 rounded-desk border border-desk-border bg-desk-bg-soft p-3 text-[12.5px]">
                    <strong>Storage</strong>
                    <span className="text-desk-muted">
                        Preferences are saved under <code>{settings.storageKey}</code>.
                    </span>
                </section>
            </div>
        </div>
    )
}

export const desktopApp = defineDesktopApp({
    id: "settings",
    name: "Settings",
    icon: "settings",
    component: SettingsApp,
    defaultSize: { width: 720, height: 580 },
    minSize: { width: 460, height: 420 },
    showOnDesktop: true,
    singleInstance: true,
    order: 35,
})
