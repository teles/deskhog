import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeAll, describe, expect, it } from "vitest"
import { DesktopShell } from "../components/DesktopShell"
import { resolveWebsiteSections } from "../components/DesktopWebsite"
import { useDesktop } from "../DesktopContext"
import { DesktopProvider } from "../DesktopProvider"
import type { DesktopApp, DesktopFile, DesktopSettings } from "../types"
import { hasWebsiteView, viewStorageKey } from "../view"

function OpensNotes() {
    const { openApp } = useDesktop()
    return (
        <button type="button" onClick={() => openApp("notes")}>
            Open notes
        </button>
    )
}

const apps: DesktopApp[] = [
    { id: "about", name: "About", component: () => <p>About body</p> },
    { id: "launcher", name: "Launcher", component: OpensNotes },
    { id: "notes", name: "Notes", component: () => null },
]

const files: DesktopFile[] = [
    { id: "readme", name: "README.md", kind: "markdown", content: "# Hello\n\nWelcome to the site." },
    {
        id: "links",
        name: "Links",
        kind: "folder",
        children: [{ id: "github", name: "GitHub", kind: "url", url: "https://github.com/example" }],
    },
]

describe("hasWebsiteView", () => {
    it("is true only when sections are configured", () => {
        expect(hasWebsiteView({})).toBe(false)
        expect(hasWebsiteView({ website: { sections: [] } })).toBe(false)
        expect(hasWebsiteView({ website: { sections: ["app:about"] } })).toBe(true)
    })
})

describe("resolveWebsiteSections", () => {
    it("resolves apps and files in order, with optional titles, skipping unknown ids", () => {
        const sections = resolveWebsiteSections(
            ["file:links", { id: "app:about", title: "Who" }, "app:missing", "file:github", "nope"],
            apps,
            files
        )

        expect(sections.map((section) => [section.kind, section.title, section.anchor])).toEqual([
            ["file", "Links", "section-file-links"],
            ["app", "Who", "section-app-about"],
            ["file", "GitHub", "section-file-github"],
        ])
    })
})

describe("website view", () => {
    let root: Root | undefined
    let container: HTMLElement | undefined
    const storageKey = "website-test"

    beforeAll(() => {
        ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    })

    afterEach(() => {
        act(() => root?.unmount())
        container?.remove()
        localStorage.clear()
    })

    async function render(settings: DesktopSettings) {
        container = document.createElement("div")
        document.body.append(container)
        root = createRoot(container)
        await act(async () => {
            root?.render(
                <DesktopProvider apps={apps} files={files} settings={{ storageKey, title: "Site", ...settings }}>
                    <DesktopShell />
                </DesktopProvider>
            )
        })
    }

    const click = (element: Element | null | undefined) => act(() => (element as HTMLElement | null)?.click())
    const toggle = (label: string) =>
        [...document.querySelectorAll(".desktop-ui__website-toggle")].find((element) =>
            element.textContent?.includes(label)
        )
    const isWebsite = () => document.querySelector(".desktop-ui--website") !== null

    it("stays on the desktop without website settings, even with a stored website view", async () => {
        localStorage.setItem(viewStorageKey(storageKey), "website")
        await render({})

        expect(isWebsite()).toBe(false)
        expect(toggle("Website")).toBeUndefined()
    })

    it("switches to the website and back, and remembers the choice", async () => {
        await render({ website: { sections: ["app:about", "file:readme", "file:links"], tagline: "Hi there" } })
        expect(isWebsite()).toBe(false)

        click(toggle("Website"))
        expect(isWebsite()).toBe(true)
        expect(localStorage.getItem(viewStorageKey(storageKey))).toBe("website")

        const nav = [...document.querySelectorAll(".desktop-ui__website-nav a")]
        expect(nav.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
            ["About", "#section-app-about"],
            ["README.md", "#section-file-readme"],
            ["Links", "#section-file-links"],
        ])
        expect(document.querySelector(".desktop-ui__website-hero-card")?.textContent).toBe("SiteHi there")
        expect(document.querySelector("#section-app-about")?.textContent).toContain("About body")
        expect(document.querySelector("#section-file-readme h1")?.textContent).toBe("Hello")
        expect(document.querySelector<HTMLAnchorElement>("#section-file-links a.desktop-ui__website-link")?.href).toBe(
            "https://github.com/example"
        )

        click(toggle("View as desktop"))
        expect(isWebsite()).toBe(false)
        expect(localStorage.getItem(viewStorageKey(storageKey))).toBe("desktop")
    })

    it("opens on the stored view", async () => {
        localStorage.setItem(viewStorageKey(storageKey), "website")
        await render({ website: { sections: ["app:about"] } })

        expect(isWebsite()).toBe(true)
        expect(document.querySelector(".desktop-ui__website-footer")?.textContent).toContain("Site")
    })

    it("returns to the desktop when a section opens a window", async () => {
        localStorage.setItem(viewStorageKey(storageKey), "website")
        await render({ website: { sections: ["app:launcher"] } })

        click([...document.querySelectorAll("button")].find((button) => button.textContent === "Open notes"))

        expect(isWebsite()).toBe(false)
        expect(document.querySelector('section[aria-label="Notes"]')).not.toBeNull()
    })
})
