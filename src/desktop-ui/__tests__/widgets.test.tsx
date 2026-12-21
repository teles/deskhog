import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { DesktopWidgets } from "../components/DesktopWidgets"
import { DesktopProvider } from "../DesktopProvider"
import { mobileLauncherPageSize, paginateMobileLauncher } from "../mobileLauncher"
import type { DesktopWidget, DesktopWidgetSize } from "../types"

const widget = (id: string, size?: DesktopWidgetSize, extra: Partial<DesktopWidget> = {}): DesktopWidget => ({
    id,
    title: id,
    size,
    component: () => <p>{id} body</p>,
    ...extra,
})
const items = (count: number) => Array.from({ length: count }, (_, index) => `item-${index}`)
const ids = (widgets: DesktopWidget[]) => widgets.map((entry) => entry.id)

describe("paginateMobileLauncher", () => {
    it("pages items without widgets", () => {
        const pages = paginateMobileLauncher(items(45), [])

        expect(pages.map((page) => page.items.length)).toEqual([20, 20, 5])
        expect(pages.every((page) => page.widgets.length === 0)).toBe(true)
    })

    it("puts widgets on page one and fills the cells they leave", () => {
        const pages = paginateMobileLauncher(items(14), [widget("a"), widget("b")])

        expect(ids(pages[0].widgets)).toEqual(["a", "b"])
        expect(pages[0].items).toEqual(items(12))
        expect(pages[1].items).toEqual(["item-12", "item-13"])
    })

    it("counts medium widgets as eight cells and large ones as sixteen", () => {
        expect(paginateMobileLauncher(items(30), [widget("m", "medium")])[0].items).toHaveLength(12)
        expect(paginateMobileLauncher(items(30), [widget("l", "large")])[0].items).toHaveLength(4)
    })

    it("pairs small widgets and leaves out what does not fit in five rows", () => {
        const widgets = [widget("s1"), widget("l", "large"), widget("m", "medium"), widget("s2")]
        const [first] = paginateMobileLauncher(items(10), widgets)

        // s1 takes rows 1-2, the large one does not fit in the three rows left, m takes rows 3-4, s2 pairs with s1.
        expect(ids(first.widgets)).toEqual(["s1", "m", "s2"])
        expect(first.items).toHaveLength(mobileLauncherPageSize - 16)
    })

    it("skips widgets hidden on mobile and keeps a page for widgets alone", () => {
        const pages = paginateMobileLauncher([], [widget("shown"), widget("hidden", "small", { showOnMobile: false })])

        expect(pages).toHaveLength(1)
        expect(ids(pages[0].widgets)).toEqual(["shown"])
        expect(paginateMobileLauncher([], [])).toEqual([])
    })
})

describe("DesktopWidgets", () => {
    let root: Root | undefined
    let container: HTMLElement | undefined

    beforeAll(() => {
        ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    })

    afterEach(() => {
        act(() => root?.unmount())
        container?.remove()
    })

    async function render(widgets: DesktopWidget[]) {
        container = document.createElement("div")
        document.body.append(container)
        root = createRoot(container)
        await act(async () => {
            root?.render(
                <DesktopProvider apps={[]} settings={{ persistence: false }} widgets={widgets}>
                    <DesktopWidgets />
                </DesktopProvider>
            )
        })
        return container
    }

    it("renders nothing without widgets", async () => {
        const element = await render([])
        expect(element.querySelector(".desktop-ui__widgets")).toBeNull()
    })

    it("renders each widget with its title, size, and content", async () => {
        const element = await render([widget("clock"), widget("projects", "large")])
        const frames = [...element.querySelectorAll<HTMLElement>(".desktop-ui__widget")]

        expect(frames.map((frame) => frame.getAttribute("aria-label"))).toEqual(["clock", "projects"])
        expect(frames[0].classList.contains("desktop-ui__widget--small")).toBe(true)
        expect(frames[1].classList.contains("desktop-ui__widget--large")).toBe(true)
        expect(frames[1].querySelector(".desktop-ui__widget-body")?.textContent).toBe("projects body")
    })

    it("calls the title bar action with the desktop API", async () => {
        const onSelect = vi.fn()
        const element = await render([widget("projects", "large", { action: { label: "Open", onSelect } })])
        const action = element.querySelector<HTMLButtonElement>(".desktop-ui__widget-action")

        expect(action?.getAttribute("aria-label")).toBe("Open: projects")
        act(() => action?.click())
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ openApp: expect.any(Function) }))
    })
})
