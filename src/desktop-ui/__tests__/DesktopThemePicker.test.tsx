import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { DesktopThemePicker } from "../components/DesktopThemePicker"
import { DesktopWallpaperPicker } from "../components/DesktopWallpaperPicker"
import { useDesktop, type DesktopContextValue } from "../DesktopContext"
import { DesktopProvider } from "../DesktopProvider"
import type { DesktopSettings, DesktopThemeDefinition } from "../types"

const themes: DesktopThemeDefinition[] = [
    { id: "plain", label: "Plain", description: "The default.", colorSchemes: ["light"], icons: "outline-tile" },
    {
        id: "mono",
        label: "Mono",
        era: "1984",
        colorSchemes: ["light"],
        icons: "pixel",
        wallpapers: [
            { id: "paper", label: "Paper", description: "White.", background: "white" },
            { id: "ink", label: "Ink", background: { light: "black", dark: "navy" } },
        ],
    },
    { id: "secret", label: "Secret", hidden: true, colorSchemes: ["dark"], icons: "phosphor" },
]

let root: Root | undefined
let container: HTMLElement | undefined
let desktop: DesktopContextValue | undefined

beforeAll(() => {
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    for (const key of Object.keys(document.documentElement.dataset)) delete document.documentElement.dataset[key]
})

function Capture() {
    desktop = useDesktop()
    return null
}

async function renderPickers(settings: DesktopSettings = {}) {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    await act(async () => {
        root?.render(
            <DesktopProvider apps={[]} themes={themes} settings={{ persistence: false, ...settings }}>
                <Capture />
                <DesktopThemePicker />
                <DesktopWallpaperPicker />
            </DesktopProvider>
        )
    })
}

const group = (label: string) => container!.querySelector<HTMLElement>(`[role="radiogroup"][aria-label="${label}"]`)!
const radios = (label: string) => [...group(label).querySelectorAll<HTMLButtonElement>('[role="radio"]')]
const names = (label: string) => radios(label).map((radio) => radio.querySelector("strong")?.textContent)
const checked = (label: string) =>
    radios(label)
        .filter((radio) => radio.getAttribute("aria-checked") === "true")
        .map((radio) => radio.querySelector("strong")?.textContent)

function press(element: HTMLElement, key: string) {
    act(() => {
        element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
    })
}

describe("DesktopThemePicker", () => {
    it("lists visible themes with their era, marking the default and the active one", async () => {
        await renderPickers()

        expect(names("Theme")).toEqual(["Plain", "Mono"])
        expect(checked("Theme")).toEqual(["Plain"])
        expect(radios("Theme")[0].textContent).toContain("Default")
        expect(radios("Theme")[0].textContent).toContain("The default.")
        expect(radios("Theme")[1].textContent).toContain("1984")
    })

    it("switches theme on click and keeps only the checked card in the tab order", async () => {
        await renderPickers()

        act(() => radios("Theme")[1].click())

        expect(desktop?.theme).toBe("mono")
        expect(checked("Theme")).toEqual(["Mono"])
        expect(radios("Theme").map((radio) => radio.tabIndex)).toEqual([-1, 0])
    })

    it("moves the selection with arrow keys, Home, and End", async () => {
        await renderPickers()
        const [plain] = radios("Theme")

        press(plain, "ArrowRight")
        expect(desktop?.theme).toBe("mono")
        expect(document.activeElement).toBe(radios("Theme")[1])

        press(radios("Theme")[1], "ArrowRight")
        expect(desktop?.theme).toBe("plain")

        press(radios("Theme")[0], "End")
        expect(desktop?.theme).toBe("mono")

        press(radios("Theme")[1], "Home")
        expect(desktop?.theme).toBe("plain")
    })

    it("shows a hidden theme while it is active", async () => {
        await renderPickers({ initialTheme: "secret" })

        expect(names("Theme")).toEqual(["Plain", "Mono", "Secret"])
        expect(checked("Theme")).toEqual(["Secret"])
    })
})

describe("DesktopWallpaperPicker", () => {
    it("lists the active theme's wallpapers and selects one", async () => {
        await renderPickers({ initialTheme: "mono" })

        expect(names("Wallpaper")).toEqual(["Paper", "Ink"])
        expect(checked("Wallpaper")).toEqual(["Paper"])

        const previews = radios("Wallpaper").map(
            (radio) => radio.querySelector<HTMLElement>(".desktop-ui__option-preview")?.style.background
        )
        expect(previews).toEqual(["white", "black"])

        act(() => radios("Wallpaper")[1].click())
        expect(desktop?.wallpaper).toBe("ink")
        expect(checked("Wallpaper")).toEqual(["Ink"])
    })
})
