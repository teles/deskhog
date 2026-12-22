import { DesktopThemePicker, DesktopWallpaperPicker, defineDesktopApp, useDesktop } from "../../../desktop-ui"

function SettingsApp() {
    const { colorScheme, colorSchemes, settings, setColorScheme, windows } = useDesktop()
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
                            Each theme is an era of desktop design. Theme, mode, and wallpaper are saved on this device.
                        </p>
                    </div>
                    <DesktopThemePicker />
                    {colorSchemes.length > 1 && (
                        <div className="flex flex-wrap gap-2">
                            {colorSchemes.map((candidate) => (
                                <button
                                    aria-pressed={colorScheme === candidate}
                                    className={
                                        colorScheme === candidate
                                            ? "desktop-ui__button border-desk-accent bg-desk-accent-soft"
                                            : "desktop-ui__button"
                                    }
                                    key={candidate}
                                    onClick={() => setColorScheme(candidate)}
                                    type="button"
                                >
                                    {candidate[0].toUpperCase() + candidate.slice(1)}
                                </button>
                            ))}
                        </div>
                    )}
                </section>

                <section className="grid gap-3">
                    <h2 className="m-0 text-[15px]">Wallpaper</h2>
                    <DesktopWallpaperPicker />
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
