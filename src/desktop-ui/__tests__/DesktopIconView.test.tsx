import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { DesktopIconView } from "../components/DesktopIconView"
import { DesktopProvider } from "../DesktopProvider"
import { getFileIcon, toDesktopIconSpec } from "../glyphs"
import type { DesktopIcon } from "../types"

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

function render(node: React.ReactNode) {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    act(() => root?.render(node))
    return container
}

function Custom() {
    return <svg data-testid="custom" />
}

describe("DesktopIconView", () => {
    it("renders a glyph name as a tile from 24px up", () => {
        const view = render(<DesktopIconView icon="folder" size={40} />)
        const icon = view.querySelector<HTMLElement>(".desktop-ui__icon")

        expect(icon?.dataset.glyph).toBe("folder")
        expect(icon?.classList.contains("desktop-ui__icon--tile")).toBe(true)
        expect(icon?.style.getPropertyValue("--desktop-icon-size")).toBe("40px")
        expect(icon?.querySelector("svg")).not.toBeNull()
    })

    it("passes the spec color to the treatment", () => {
        const view = render(<DesktopIconView icon={{ glyph: "timer", color: "tomato" }} size={16} />)
        const icon = view.querySelector<HTMLElement>(".desktop-ui__icon")

        expect(icon?.classList.contains("desktop-ui__icon--inline")).toBe(true)
        expect(icon?.style.getPropertyValue("--desktop-icon-color")).toBe("tomato")
    })

    it("renders React elements unchanged", () => {
        const view = render(<DesktopIconView icon={<Custom />} size={40} />)

        expect(view.querySelector('[data-testid="custom"]')).not.toBeNull()
        expect(view.querySelector(".desktop-ui__icon")).toBeNull()
    })

    it("uses the fallback for an empty icon or an unknown glyph", () => {
        const view = render(
            <>
                <DesktopIconView icon={undefined} fallback="app" />
                <DesktopIconView icon="does-not-exist" fallback="file" />
                <DesktopIconView icon="does-not-exist" />
            </>
        )

        expect([...view.querySelectorAll<HTMLElement>(".desktop-ui__icon")].map((icon) => icon.dataset.glyph)).toEqual([
            "app",
            "file",
        ])
    })

    it("resolves glyphs registered with the provider", () => {
        const view = render(
            <DesktopProvider apps={[]} glyphs={{ hog: Custom }} settings={{ persistence: false }}>
                <DesktopIconView icon="hog" />
            </DesktopProvider>
        )

        expect(view.querySelector('[data-glyph="hog"] [data-testid="custom"]')).not.toBeNull()
    })
})

describe("icon helpers", () => {
    it("normalizes glyph names and specs, and ignores elements", () => {
        const element: DesktopIcon = <Custom />

        expect(toDesktopIconSpec("folder")).toEqual({ glyph: "folder" })
        expect(toDesktopIconSpec({ glyph: "timer", color: "red" })).toEqual({ glyph: "timer", color: "red" })
        expect(toDesktopIconSpec(element)).toBeUndefined()
        expect(toDesktopIconSpec("")).toBeUndefined()
    })

    it("gives files without an icon the icon of their kind", () => {
        expect(getFileIcon({ kind: "folder" })).toMatchObject({ glyph: "folder" })
        expect(getFileIcon({ kind: "url" })).toMatchObject({ glyph: "globe" })
        expect(getFileIcon({ kind: "image", icon: "camera" })).toBe("camera")
    })
})
