import { describe, expect, it } from "vitest"
import { getDesktopItems } from "../desktopItems"
import type { DesktopApp, DesktopFile } from "../types"

const noopComponent = () => null

const apps: DesktopApp[] = [
    { id: "notes", name: "Notes", component: noopComponent },
    { id: "settings", name: "Settings", component: noopComponent, showOnDesktop: false },
    { id: "terminal", name: "Terminal", component: noopComponent, icon: "term-icon" },
]

const files: DesktopFile[] = [
    { id: "readme", name: "Readme.md", kind: "markdown" },
    { id: "secret", name: "Secret.md", kind: "markdown", showOnDesktop: false },
    { id: "docs", name: "Docs", kind: "folder", children: [] },
    { id: "logo", name: "Logo.png", kind: "image", icon: "custom-icon" },
]

describe("getDesktopItems", () => {
    it("filters apps and files marked as hidden from the desktop", () => {
        const items = getDesktopItems(apps, files)
        const labels = items.map((item) => item.label)

        expect(labels).toContain("Notes")
        expect(labels).toContain("Terminal")
        expect(labels).not.toContain("Settings")
        expect(labels).toContain("Readme.md")
        expect(labels).not.toContain("Secret.md")
    })

    it("uses an explicit icon when provided and a default folder/file icon otherwise", () => {
        const items = getDesktopItems([apps[2]], [files[2], files[3], files[0]])

        const terminal = items.find((item) => item.label === "Terminal")
        const folder = items.find((item) => item.label === "Docs")
        const logo = items.find((item) => item.label === "Logo.png")
        const readme = items.find((item) => item.label === "Readme.md")

        expect(terminal?.icon).toBe("term-icon")
        expect(logo?.icon).toBe("custom-icon")
        expect(folder?.icon).toBeDefined()
        expect(readme?.icon).toBeDefined()
    })

    it("returns app items before file items and tags them with the right kind", () => {
        const items = getDesktopItems(apps, files)
        const appCount = items.filter((item) => item.kind === "app").length

        expect(items.slice(0, appCount).every((item) => item.kind === "app")).toBe(true)
        expect(items.slice(appCount).every((item) => item.kind === "file")).toBe(true)
    })

    it("namespaces app and file ids so they cannot collide", () => {
        const items = getDesktopItems(apps, files)
        const ids = items.map((item) => item.id)

        expect(new Set(ids).size).toBe(ids.length)
        expect(items.find((item) => item.label === "Notes")?.id).toBe("app:notes")
        expect(items.find((item) => item.label === "Readme.md")?.id).toBe("file:readme")
    })
})
