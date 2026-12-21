import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { DesktopShell } from "../components/DesktopShell"
import { useDesktop, type DesktopContextValue } from "../DesktopContext"
import { DesktopProvider } from "../DesktopProvider"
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
async function renderDesktop(children?: ReactNode): Promise<() => DesktopContextValue> {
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
            <DesktopProvider apps={apps} settings={{ persistence: false }}>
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
