import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { DesktopShell } from "../components/DesktopShell"
import { useDesktop, type DesktopContextValue } from "../DesktopContext"
import { DesktopProvider, type DesktopProviderProps } from "../DesktopProvider"
import type { DesktopApp, DesktopThemeDefinition, DesktopWindow } from "../types"

const apps: DesktopApp[] = [
    { id: "notes", name: "Notes", component: () => null },
    { id: "settings", name: "Settings", component: () => null, singleInstance: true },
]

let root: Root | undefined
let container: HTMLElement | undefined

beforeAll(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = undefined
    container = undefined
})

// Returns a getter because the context value is replaced on every render.
async function renderDesktop(
    children?: ReactNode,
    props: Omit<DesktopProviderProps, "children"> = { apps, settings: { persistence: false } }
): Promise<() => DesktopContextValue> {
    let desktop: DesktopContextValue | undefined

    function Capture() {
        desktop = useDesktop()
        return null
    }

    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => {
        root?.render(
            <DesktopProvider {...props}>
                <Capture />
                {children}
            </DesktopProvider>
        )
    })

    return () => {
        if (!desktop) throw new Error("DesktopProvider did not render")
        return desktop
    }
}

describe("DesktopProvider", () => {
    it("returns the window opened by openApp", async () => {
        const desktop = await renderDesktop()
        let opened: DesktopWindow | undefined

        await act(async () => {
            opened = desktop().openApp("notes")
        })

        expect(opened).toBeDefined()
        expect(desktop().windows.map((window) => window.id)).toEqual([opened?.id])
    })

    it("returns distinct windows when opening several in the same event", async () => {
        const desktop = await renderDesktop()
        let opened: Array<DesktopWindow | undefined> = []

        await act(async () => {
            opened = [desktop().openApp("notes"), desktop().openApp("notes")]
        })

        expect(opened[0]?.id).not.toBe(opened[1]?.id)
        expect(desktop().windows.map((window) => window.id)).toEqual(opened.map((window) => window?.id))
    })

    it("returns the existing window when reopening a single-instance app", async () => {
        const desktop = await renderDesktop()
        let first: DesktopWindow | undefined
        let second: DesktopWindow | undefined

        await act(async () => {
            first = desktop().openApp("settings")
        })
        await act(async () => {
            second = desktop().openApp("settings")
        })

        expect(second?.id).toBe(first?.id)
        expect(desktop().windows).toHaveLength(1)
    })

    it("returns undefined for an unregistered app", async () => {
        const desktop = await renderDesktop()
        const warn = console.warn
        console.warn = () => undefined

        try {
            expect(desktop().openApp("missing")).toBeUndefined()
        } finally {
            console.warn = warn
        }
    })

    it("moves keyboard focus into a newly opened window", async () => {
        const desktop = await renderDesktop(<DesktopShell />)

        await act(async () => {
            desktop().openApp("notes")
        })

        const frame = document.querySelector('section[aria-label="Notes"]')
        expect(frame).not.toBeNull()
        expect(frame?.contains(document.activeElement)).toBe(true)
    })
})

describe("DesktopProvider color scheme", () => {
    const storageKey = "color-scheme-test"

    afterEach(() => {
        localStorage.clear()
        delete document.documentElement.dataset.desktopColorScheme
    })

    it("starts with initialColorScheme and mirrors it on the document", async () => {
        const desktop = await renderDesktop(undefined, {
            apps,
            settings: { persistence: false, initialColorScheme: "dark" },
        })

        expect(desktop().colorScheme).toBe("dark")
        expect(document.documentElement.dataset.desktopColorScheme).toBe("dark")

        await act(async () => desktop().setColorScheme("light"))
        expect(desktop().colorScheme).toBe("light")
        expect(document.documentElement.dataset.desktopColorScheme).toBe("light")
    })

    it("still accepts light and dark through initialTheme and setTheme", async () => {
        const desktop = await renderDesktop(undefined, { apps, settings: { persistence: false, initialTheme: "dark" } })

        expect(desktop().colorScheme).toBe("dark")
        expect(desktop().theme).toBe("retro")

        await act(async () => desktop().setTheme("light"))
        expect(desktop().colorScheme).toBe("light")
        expect(desktop().theme).toBe("retro")
    })

    it("migrates a color scheme saved under the key that now holds the theme", async () => {
        localStorage.setItem(`${storageKey}:theme`, "dark")
        const desktop = await renderDesktop(undefined, { apps, settings: { storageKey } })

        expect(desktop().colorScheme).toBe("dark")
        expect(localStorage.getItem(`${storageKey}:color-scheme`)).toBe("dark")
        expect(localStorage.getItem(`${storageKey}:theme`)).toBe("retro")
    })

    it("does not persist the color scheme when persistence.colorScheme is off", async () => {
        localStorage.setItem(`${storageKey}:color-scheme`, "dark")
        const desktop = await renderDesktop(undefined, {
            apps,
            settings: { storageKey, persistence: { colorScheme: false } },
        })

        expect(desktop().colorScheme).toBe("light")
    })
})

describe("DesktopProvider themes", () => {
    const storageKey = "theme-test"
    const paper = { id: "paper", label: "Paper", background: "#fdfaf3" }
    const night = { id: "night", label: "Night", background: "#0b1120" }
    const themes: DesktopThemeDefinition[] = [
        { id: "plain", label: "Plain", colorSchemes: ["light", "dark"], icons: "outline-tile" },
        {
            id: "mono",
            label: "Mono",
            era: "1984",
            colorSchemes: ["light"],
            icons: "pixel",
            layout: { titleAlign: "center", dock: "full-width", motion: "none" },
            wallpapers: [paper, night],
        },
    ]

    afterEach(() => {
        localStorage.clear()
        for (const key of Object.keys(document.documentElement.dataset)) delete document.documentElement.dataset[key]
    })

    it("starts with the first registered theme and mirrors it on the document", async () => {
        const desktop = await renderDesktop(undefined, { apps, themes, settings: { persistence: false } })
        const { dataset } = document.documentElement

        expect(desktop().theme).toBe("plain")
        expect(desktop().activeTheme).toBe(themes[0])
        expect(dataset.desktopTheme).toBe("plain")
        expect(dataset.desktopIcons).toBe("outline-tile")
        expect(dataset.desktopTitleAlign).toBe("left")
        expect(dataset.desktopDock).toBe("floating")
        expect(dataset.desktopMotion).toBe("subtle")
    })

    it("selects a theme by id and applies its layout", async () => {
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            settings: { persistence: false, initialTheme: "mono" },
        })
        const { dataset } = document.documentElement

        expect(desktop().theme).toBe("mono")
        expect(desktop().layout).toEqual({ titleAlign: "center", dock: "full-width", motion: "none" })
        expect(dataset.desktopIcons).toBe("pixel")
        expect(dataset.desktopDock).toBe("full-width")

        await act(async () => desktop().setTheme("plain"))
        expect(dataset.desktopTheme).toBe("plain")

        await act(async () => desktop().setTheme("missing"))
        expect(desktop().theme).toBe("plain")
    })

    it("falls back to the first theme for an unknown initial theme", async () => {
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            settings: { persistence: false, initialTheme: "missing" },
        })

        expect(desktop().theme).toBe("plain")
    })

    it("uses a supported color scheme and keeps the preference for the next theme", async () => {
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            settings: { persistence: false, initialColorScheme: "dark" },
        })

        expect(desktop().colorScheme).toBe("dark")

        await act(async () => desktop().setTheme("mono"))
        expect(desktop().colorScheme).toBe("light")
        expect(desktop().colorSchemes).toEqual(["light"])
        expect(document.documentElement.dataset.desktopColorScheme).toBe("light")

        await act(async () => desktop().setTheme("plain"))
        expect(desktop().colorScheme).toBe("dark")
    })

    it("persists the theme and restores it on the next visit", async () => {
        const desktop = await renderDesktop(undefined, { apps, themes, settings: { storageKey } })

        await act(async () => desktop().setTheme("mono"))
        expect(localStorage.getItem(`${storageKey}:theme`)).toBe("mono")

        act(() => root?.unmount())
        const next = await renderDesktop(undefined, { apps, themes, settings: { storageKey } })
        expect(next().theme).toBe("mono")
    })

    it("offers each theme's wallpapers and remembers the choice per theme", async () => {
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            wallpapers: [paper],
            settings: { storageKey, initialTheme: "mono" },
        })

        expect(desktop().wallpapers.map((wallpaper) => wallpaper.id)).toEqual(["paper", "night"])
        expect(desktop().wallpaper).toBe("paper")

        await act(async () => desktop().setWallpaper("night"))
        expect(desktop().wallpaper).toBe("night")
        expect(localStorage.getItem(`${storageKey}:wallpaper:mono`)).toBe("night")

        await act(async () => desktop().setTheme("plain"))
        expect(desktop().wallpapers.map((wallpaper) => wallpaper.id)).toEqual(["paper"])
        expect(desktop().wallpaper).toBe("paper")

        await act(async () => desktop().setTheme("mono"))
        expect(desktop().wallpaper).toBe("night")
    })

    it("reads the wallpaper saved before wallpapers were stored per theme", async () => {
        localStorage.setItem(`${storageKey}:wallpaper`, "night")
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            settings: { storageKey, initialTheme: "mono" },
        })

        expect(desktop().wallpaper).toBe("night")
    })
})

describe("DesktopProvider wallpapers", () => {
    const wallpapers = [
        { id: "paper", label: "Paper", background: "#fdfaf3" },
        { id: "night", label: "Night", background: { light: "#dde3ee", dark: "#0b1120" } },
    ]

    it("exposes registered wallpapers and paints the active one", async () => {
        const desktop = await renderDesktop(<DesktopShell />, {
            apps,
            wallpapers,
            settings: { persistence: false, wallpaper: "night", initialColorScheme: "dark" },
        })

        expect(desktop().wallpapers).toBe(wallpapers)
        expect(desktop().wallpaper).toBe("night")
        const shell = document.querySelector<HTMLElement>(".desktop-ui")
        expect(shell?.style.getPropertyValue("--desktop-wallpaper")).toBe("#0b1120")
    })

    it("falls back to the first registered wallpaper for an unknown id", async () => {
        const desktop = await renderDesktop(undefined, {
            apps,
            wallpapers,
            settings: { persistence: false, wallpaper: "aurora" },
        })

        expect(desktop().wallpaper).toBe("paper")
    })
})

describe("DesktopProvider theme from the URL", () => {
    const storageKey = "url-theme-test"
    const themes: DesktopThemeDefinition[] = [
        { id: "plain", label: "Plain", colorSchemes: ["light"], icons: "outline-tile" },
        { id: "mono", label: "Mono", era: "1984", colorSchemes: ["light"], icons: "pixel" },
        { id: "secret", label: "Secret", hidden: true, colorSchemes: ["dark"], icons: "phosphor" },
    ]

    afterEach(() => {
        localStorage.clear()
        window.history.replaceState(null, "", "/")
        for (const key of Object.keys(document.documentElement.dataset)) delete document.documentElement.dataset[key]
    })

    it("selects the theme named by ?theme= and removes the parameter", async () => {
        window.history.replaceState(null, "", "/?theme=1984&ref=link")
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            settings: { persistence: false, allowThemeFromUrl: true },
        })

        expect(desktop().theme).toBe("mono")
        expect(window.location.search).toBe("?ref=link")
    })

    it("matches hidden themes by label and beats the saved theme", async () => {
        localStorage.setItem(`${storageKey}:theme`, "mono")
        window.history.replaceState(null, "", "/?theme=Secret")
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            settings: { storageKey, persistence: { theme: true }, allowThemeFromUrl: true },
        })

        expect(desktop().theme).toBe("secret")
        expect(desktop().colorScheme).toBe("dark")
        expect(localStorage.getItem(`${storageKey}:theme`)).toBe("secret")
        expect(window.location.search).toBe("")
    })

    it("ignores unknown names", async () => {
        window.history.replaceState(null, "", "/?theme=nope")
        const desktop = await renderDesktop(undefined, {
            apps,
            themes,
            settings: { persistence: false, allowThemeFromUrl: true },
        })

        expect(desktop().theme).toBe("plain")
    })

    it("leaves the URL alone unless allowThemeFromUrl is on", async () => {
        window.history.replaceState(null, "", "/?theme=mono")
        const desktop = await renderDesktop(undefined, { apps, themes, settings: { persistence: false } })

        expect(desktop().theme).toBe("plain")
        expect(window.location.search).toBe("?theme=mono")
    })
})

describe("DesktopProvider getThemeWallpapers", () => {
    it("returns a theme's own wallpapers, or the provider's for themes without any", async () => {
        const own = [{ id: "dots", label: "Dots", background: "white" }]
        const fallback = [{ id: "plain", label: "Plain", background: "gray" }]
        const desktop = await renderDesktop(undefined, {
            apps,
            wallpapers: fallback,
            themes: [
                { id: "plain", label: "Plain", colorSchemes: ["light"], icons: "outline-tile" },
                { id: "mono", label: "Mono", colorSchemes: ["light"], icons: "pixel", wallpapers: own },
            ],
            settings: { persistence: false },
        })

        expect(desktop().getThemeWallpapers("mono")).toBe(own)
        expect(desktop().getThemeWallpapers("plain")).toBe(fallback)
        expect(desktop().getThemeWallpapers("missing")).toBe(fallback)
    })
})
