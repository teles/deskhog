import { describe, expect, it } from "vitest"
import type { DesktopApp, DesktopWindow } from "../types"
import { createWindowId } from "../utils"
import { windowReducer, type WorkspaceBounds } from "../windowReducer"

const bounds: WorkspaceBounds = { width: 1200, height: 800 }

const testApp: DesktopApp = {
    id: "test-app",
    name: "Test",
    component: () => null,
    defaultSize: { width: 400, height: 300 },
    minSize: { width: 200, height: 150 },
}

function open(state: DesktopWindow[], appId = "test-app"): DesktopWindow[] {
    return windowReducer(state, {
        type: "open",
        id: createWindowId(appId),
        input: { appId },
        app: { ...testApp, id: appId },
        bounds,
    })
}

function getOnly(state: DesktopWindow[]): DesktopWindow {
    expect(state).toHaveLength(1)
    return state[0]
}

describe("windowReducer", () => {
    it("opens a window with sized clamped to bounds and assigns z-index", () => {
        const state = open([])
        const w = getOnly(state)
        expect(w.appId).toBe("test-app")
        expect(w.status).toBe("open")
        expect(w.size.width).toBeLessThanOrEqual(bounds.width)
        expect(w.size.height).toBeLessThanOrEqual(bounds.height)
        expect(w.zIndex).toBe(1)
        expect(w.isMaximized).toBe(false)
    })

    it("uses the window id provided by the caller", () => {
        const state = windowReducer([], {
            type: "open",
            id: "fixed-id",
            input: { appId: "test-app" },
            app: testApp,
            bounds,
        })
        expect(getOnly(state).id).toBe("fixed-id")
    })

    it("opens multiple windows with increasing z-indexes", () => {
        let state: DesktopWindow[] = []
        state = open(state, "a")
        state = open(state, "b")
        state = open(state, "c")
        expect(state.map((w) => w.zIndex)).toEqual([1, 2, 3])
    })

    it("focuses an existing single-instance app instead of opening another window", () => {
        let state: DesktopWindow[] = []
        state = windowReducer(state, {
            type: "open",
            id: createWindowId("settings"),
            input: { appId: "settings" },
            app: { ...testApp, id: "settings", singleInstance: true },
            bounds,
        })
        state = windowReducer(state, { type: "minimize", id: state[0].id })
        state = open(state, "notes")
        state = windowReducer(state, {
            type: "open",
            id: createWindowId("settings"),
            input: { appId: "settings" },
            app: { ...testApp, id: "settings", singleInstance: true },
            bounds,
        })

        expect(state.filter((w) => w.appId === "settings")).toHaveLength(1)
        expect(state[0].status).toBe("open")
        expect(state[0].zIndex).toBe(3)
    })

    it("focuses a window by raising its z-index", () => {
        let state: DesktopWindow[] = []
        state = open(state, "a")
        state = open(state, "b")
        const a = state[0]
        state = windowReducer(state, { type: "focus", id: a.id })
        const focused = state.find((w) => w.id === a.id)!
        expect(focused.zIndex).toBe(3)
    })

    it("focus restores a minimized window", () => {
        let state = open([], "a")
        const a = state[0]
        state = windowReducer(state, { type: "minimize", id: a.id })
        expect(state[0].status).toBe("minimized")
        state = windowReducer(state, { type: "focus", id: a.id })
        expect(state[0].status).toBe("open")
    })

    it("marks a window as closing before removal", () => {
        let state = open([], "a")
        state = open(state, "b")
        const closingId = state[0].id
        state = windowReducer(state, { type: "close", id: closingId })
        expect(state).toHaveLength(2)
        expect(state.find((w) => w.id === closingId)?.status).toBe("closing")

        state = windowReducer(state, { type: "remove", id: closingId })
        expect(state).toHaveLength(1)
        expect(state[0].appId).toBe("b")
    })

    it("closeAll marks all windows as closing before removal", () => {
        let state = open([], "a")
        state = open(state, "b")
        state = windowReducer(state, { type: "closeAll" })
        expect(state.map((w) => w.status)).toEqual(["closing", "closing"])
        state = windowReducer(state, { type: "remove", id: state[0].id })
        state = windowReducer(state, { type: "remove", id: state[0].id })
        expect(state).toEqual([])
    })

    it("does not revive a closing window when focused", () => {
        let state = open([], "a")
        state = windowReducer(state, { type: "close", id: state[0].id })
        state = windowReducer(state, { type: "focus", id: state[0].id })
        expect(state[0].status).toBe("closing")
    })

    it("minimizes and restores via focus", () => {
        let state = open([], "a")
        state = windowReducer(state, { type: "minimize", id: state[0].id })
        expect(state[0].status).toBe("minimized")
        state = windowReducer(state, { type: "focus", id: state[0].id })
        expect(state[0].status).toBe("open")
    })

    it("maximizes a window and restores its previous geometry", () => {
        let state = open([], "a")
        const original = state[0]
        state = windowReducer(state, { type: "maximize", id: original.id, bounds })
        const max = state[0]
        expect(max.isMaximized).toBe(true)
        expect(max.size).toEqual({ width: bounds.width, height: bounds.height })
        expect(max.position).toEqual({ x: 0, y: 0 })
        expect(max.previousSize).toEqual(original.size)

        state = windowReducer(state, { type: "maximize", id: original.id, bounds })
        const restored = state[0]
        expect(restored.isMaximized).toBe(false)
        expect(restored.size).toEqual(original.size)
        expect(restored.position).toEqual(original.position)
    })

    it("snaps to left and right halves", () => {
        let state = open([], "a")
        state = windowReducer(state, { type: "snap", id: state[0].id, side: "left", bounds })
        expect(state[0].position).toEqual({ x: 0, y: 0 })
        expect(state[0].size.width).toBe(bounds.width / 2)

        state = windowReducer(state, { type: "snap", id: state[0].id, side: "right", bounds })
        expect(state[0].position.x).toBe(bounds.width / 2)
    })

    it("cycles focus to the bottom window", () => {
        let state: DesktopWindow[] = []
        state = open(state, "a")
        state = open(state, "b")
        state = open(state, "c")
        const initialOrder = [...state].sort((a, b) => a.zIndex - b.zIndex)
        const bottom = initialOrder[0]

        state = windowReducer(state, { type: "cycle" })
        const newTop = state.reduce((acc, w) => (w.zIndex > acc.zIndex ? w : acc))
        expect(newTop.id).toBe(bottom.id)
    })

    it("cycle is a no-op with fewer than two open windows", () => {
        const initial = open([])
        const next = windowReducer(initial, { type: "cycle" })
        expect(next).toEqual(initial)
    })

    it("restores a persisted layout and clamps restored windows", () => {
        const restored: DesktopWindow = {
            ...open([], "a")[0],
            id: "persisted-window",
            position: { x: 2000, y: 2000 },
            size: { width: 900, height: 900 },
        }

        const state = windowReducer([], {
            type: "restoreLayout",
            windows: [restored],
            bounds: { width: 500, height: 360 },
        })

        expect(state[0].id).toBe("persisted-window")
        expect(state[0].position.x).toBeLessThanOrEqual(380)
        expect(state[0].position.y).toBeLessThanOrEqual(316)
        expect(state[0].size).toEqual({ width: 500, height: 360 })
    })

    it("update applies a transformer", () => {
        let state = open([], "a")
        state = windowReducer(state, {
            type: "update",
            id: state[0].id,
            updater: (w) => ({ ...w, title: "Renamed" }),
        })
        expect(state[0].title).toBe("Renamed")
    })

    it("rebound clamps windows into the new viewport", () => {
        let state = open([], "a")
        state = windowReducer(state, {
            type: "update",
            id: state[0].id,
            updater: (w) => ({ ...w, position: { x: 1500, y: 2000 }, size: { width: 4000, height: 4000 } }),
        })
        const small: WorkspaceBounds = { width: 600, height: 400 }
        state = windowReducer(state, { type: "rebound", bounds: small })
        expect(state[0].size.width).toBeLessThanOrEqual(small.width)
        expect(state[0].size.height).toBeLessThanOrEqual(small.height)
        expect(state[0].position.x).toBeLessThanOrEqual(small.width - 120)
        expect(state[0].position.y).toBeLessThanOrEqual(small.height - 44)
    })

    it("setTitle and setData update only the matching window", () => {
        let state = open([], "a")
        state = open(state, "b")
        state = windowReducer(state, { type: "setTitle", id: state[0].id, title: "Hello" })
        state = windowReducer(state, { type: "setData", id: state[1].id, data: { x: 1 } })
        expect(state[0].title).toBe("Hello")
        expect(state[1].data).toEqual({ x: 1 })
        expect(state[0].data).toBeUndefined()
    })
})
