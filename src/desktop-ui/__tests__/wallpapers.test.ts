import { describe, expect, it } from "vitest"
import { desktopWallpapers, isDesktopWallpaper } from "../wallpapers"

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
