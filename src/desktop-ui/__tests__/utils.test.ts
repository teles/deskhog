import { describe, expect, it } from "vitest"
import { clamp, createWindowId, getOverflowOffset, isTypingTarget, mergePoint, mergeSize } from "../utils"

describe("utils", () => {
    describe("clamp", () => {
        it("returns the value when it is within range", () => {
            expect(clamp(5, 0, 10)).toBe(5)
        })

        it("returns the lower bound when below the range", () => {
            expect(clamp(-3, 0, 10)).toBe(0)
        })

        it("returns the upper bound when above the range", () => {
            expect(clamp(42, 0, 10)).toBe(10)
        })
    })

    describe("createWindowId", () => {
        it("uses the provided prefix and produces unique ids", () => {
            const a = createWindowId("notes")
            const b = createWindowId("notes")
            expect(a.startsWith("notes-")).toBe(true)
            expect(b.startsWith("notes-")).toBe(true)
            expect(a).not.toBe(b)
        })
    })

    describe("mergeSize / mergePoint", () => {
        it("falls back to base values when override is missing", () => {
            expect(mergeSize({ width: 10, height: 20 })).toEqual({ width: 10, height: 20 })
            expect(mergePoint({ x: 1, y: 2 })).toEqual({ x: 1, y: 2 })
        })

        it("uses overrides when provided", () => {
            expect(mergeSize({ width: 10, height: 20 }, { width: 99 })).toEqual({ width: 99, height: 20 })
            expect(mergePoint({ x: 1, y: 2 }, { y: 99 })).toEqual({ x: 1, y: 99 })
        })
    })

    describe("getOverflowOffset", () => {
        const bounds = { width: 1000, height: 600 }

        it("does not move a box that already fits", () => {
            expect(getOverflowOffset({ x: 100, y: 100, width: 200, height: 200 }, bounds)).toEqual({ x: 0, y: 0 })
        })

        it("moves a box back inside the right and bottom edges, keeping the margin", () => {
            expect(getOverflowOffset({ x: 900, y: 500, width: 200, height: 200 }, bounds)).toEqual({ x: 108, y: 108 })
        })

        it("never pushes the top-left corner past the margin when the box is too big", () => {
            expect(getOverflowOffset({ x: 50, y: 20, width: 2000, height: 2000 }, bounds)).toEqual({ x: 42, y: 12 })
        })
    })

    describe("isTypingTarget", () => {
        it("returns false when target is not an HTMLElement", () => {
            expect(isTypingTarget(null)).toBe(false)
        })

        it("detects inputs, textareas and contenteditable elements", () => {
            const input = document.createElement("input")
            const textarea = document.createElement("textarea")
            const editable = document.createElement("div")
            editable.setAttribute("contenteditable", "true")
            const div = document.createElement("div")

            expect(isTypingTarget(input)).toBe(true)
            expect(isTypingTarget(textarea)).toBe(true)
            expect(isTypingTarget(editable)).toBe(true)
            expect(isTypingTarget(div)).toBe(false)
        })
    })
})
