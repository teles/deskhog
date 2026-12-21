import { describe, expect, it } from "vitest"
import {
    defineDesktopWallpaper,
    desktopWallpapers,
    findDesktopWallpaper,
    getWallpaperStyle,
    isDesktopWallpaper,
    resolveWallpaperBackground,
} from "../wallpapers"

describe("wallpapers", () => {
    it("exposes a non-empty wallpaper catalog", () => {
        expect(desktopWallpapers.length).toBeGreaterThan(0)
        for (const wallpaper of desktopWallpapers) {
            expect(typeof wallpaper.id).toBe("string")
            expect(typeof wallpaper.label).toBe("string")
        }
    })

    it("recognises known wallpaper ids", () => {
        for (const wallpaper of desktopWallpapers) {
            expect(isDesktopWallpaper(wallpaper.id)).toBe(true)
        }
    })

    it("rejects unknown values and non-strings", () => {
        expect(isDesktopWallpaper("not-a-wallpaper")).toBe(false)
        expect(isDesktopWallpaper(42)).toBe(false)
        expect(isDesktopWallpaper(undefined)).toBe(false)
        expect(isDesktopWallpaper(null)).toBe(false)
    })
})

describe("wallpaper definitions", () => {
    const custom = defineDesktopWallpaper({
        id: "paper",
        label: "Paper",
        background: { light: "#fdfaf3", dark: "#1b1a17" },
    })

    it("gives every built-in wallpaper a background for both color schemes", () => {
        for (const wallpaper of desktopWallpapers) {
            expect(resolveWallpaperBackground(wallpaper, "light")).toBeTruthy()
            expect(resolveWallpaperBackground(wallpaper, "dark")).toBeTruthy()
        }
    })

    it("resolves per-scheme backgrounds", () => {
        expect(resolveWallpaperBackground(custom, "light")).toBe("#fdfaf3")
        expect(resolveWallpaperBackground(custom, "dark")).toBe("#1b1a17")
        expect(resolveWallpaperBackground(undefined, "dark")).toBeUndefined()
    })

    it("finds registered wallpapers by id", () => {
        const registry = [...desktopWallpapers, custom]
        expect(findDesktopWallpaper(registry, "paper")).toBe(custom)
        expect(findDesktopWallpaper(registry, "missing")).toBeUndefined()
        expect(findDesktopWallpaper(registry, null)).toBeUndefined()
    })

    it("exposes the background as the --desktop-wallpaper custom property", () => {
        expect(getWallpaperStyle(custom, "dark")).toEqual({ "--desktop-wallpaper": "#1b1a17" })
        expect(getWallpaperStyle(undefined, "light")).toEqual({})
    })
})
