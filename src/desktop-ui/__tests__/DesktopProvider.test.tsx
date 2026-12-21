import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { DesktopShell } from "../components/DesktopShell"
import { useDesktop, type DesktopContextValue } from "../DesktopContext"
import { DesktopProvider, type DesktopProviderProps } from "../DesktopProvider"
import type { DesktopApp, DesktopWindow } from "../types"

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

    it("keeps the deprecated initialTheme and setTheme working as aliases", async () => {
        const desktop = await renderDesktop(undefined, { apps, settings: { persistence: false, initialTheme: "dark" } })

        expect(desktop().colorScheme).toBe("dark")
        expect(desktop().theme).toBe("dark")

        await act(async () => desktop().setTheme("light"))
        expect(desktop().colorScheme).toBe("light")
    })

    it("migrates a color scheme saved under the legacy theme key", async () => {
        localStorage.setItem(`${storageKey}:theme`, "dark")
        const desktop = await renderDesktop(undefined, { apps, settings: { storageKey } })

        expect(desktop().colorScheme).toBe("dark")
        expect(localStorage.getItem(`${storageKey}:color-scheme`)).toBe("dark")
        expect(localStorage.getItem(`${storageKey}:theme`)).toBeNull()
    })

    it("honors the deprecated persistence.theme flag", async () => {
        localStorage.setItem(`${storageKey}:color-scheme`, "dark")
        const desktop = await renderDesktop(undefined, {
            apps,
            settings: { storageKey, persistence: { theme: false } },
        })

        expect(desktop().colorScheme).toBe("light")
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
