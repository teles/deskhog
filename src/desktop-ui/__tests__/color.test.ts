import { describe, expect, it } from "vitest"
import { colorsIn, composite, contrastRatio, paint, parseColor, toHex } from "./support/color"

const hex = (value: string) => toHex(parseColor(value)!)

describe("contrast test colors", () => {
    it("parses hex, rgb, and named colors", () => {
        expect(parseColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 })
        expect(parseColor("rgba(10, 20, 30, 0.5)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 })
        expect(parseColor("transparent")?.a).toBe(0)
    })

    it("mixes colors in sRGB with premultiplied alpha", () => {
        expect(hex("color-mix(in srgb, #ffffff 50%, #000000)")).toBe("#808080")
        expect(hex("color-mix(in srgb, #336699 40%, transparent)")).toBe("#33669966")
    })

    it("computes WCAG contrast ratios", () => {
        expect(contrastRatio(parseColor("#000")!, parseColor("#fff")!)).toBeCloseTo(21)
        expect(contrastRatio(parseColor("#767676")!, parseColor("#fff")!)).toBeCloseTo(4.54, 2)
    })

    it("paints translucent colors over opaque ones", () => {
        expect(toHex(composite(parseColor("rgba(0, 0, 0, 0.5)")!, parseColor("#ffffff")!))).toBe("#808080")
    })

    it("finds colors inside gradients and SVG data URLs", () => {
        const svg = `url("data:image/svg+xml,${encodeURIComponent('<svg><rect fill="#123456"/></svg>')}")`
        expect(colorsIn(`linear-gradient(#111111, #222222), ${svg}`).map(toHex)).toEqual([
            "#111111",
            "#222222",
            "#123456",
        ])
    })

    it("samples vertical gradients across the text band only", () => {
        const gloss = "linear-gradient(180deg, #ffffff 0%, #ffffff 20%, #000000 20%, #000000 100%)"
        expect(paint(gloss, { textBand: true }).map(toHex)).toEqual(["#000000"])
        expect(paint(gloss).map(toHex)).toEqual(["#ffffff", "#000000"])
    })

    it("paints background layers from the bottom up", () => {
        expect(paint("rgba(0, 0, 0, 0.5), #ffffff").map(toHex)).toEqual(["#808080"])
    })
})
