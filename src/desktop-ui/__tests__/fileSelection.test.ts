import { describe, expect, it } from "vitest"
import { getFileSelectionRange, mergeFileSelection, toggleFileSelection } from "../fileSelection"
import type { DesktopFile } from "../types"

const files = ["alpha", "beta", "gamma", "delta"].map(
    (id): DesktopFile => ({
        id,
        name: `${id}.txt`,
        kind: "text",
    })
)

describe("fileSelection", () => {
    it("toggles ids without mutating selection order", () => {
        expect(toggleFileSelection(["alpha"], "beta")).toEqual(["alpha", "beta"])
        expect(toggleFileSelection(["alpha", "beta"], "alpha")).toEqual(["beta"])
    })

    it("selects a contiguous range between anchor and target", () => {
        expect(getFileSelectionRange(files, "beta", "delta")).toEqual(["beta", "gamma", "delta"])
        expect(getFileSelectionRange(files, "delta", "beta")).toEqual(["beta", "gamma", "delta"])
    })

    it("falls back to the target when the anchor is unavailable", () => {
        expect(getFileSelectionRange(files, undefined, "gamma")).toEqual(["gamma"])
        expect(getFileSelectionRange(files, "missing", "gamma")).toEqual(["gamma"])
    })

    it("merges selections uniquely", () => {
        expect(mergeFileSelection(["alpha", "beta"], ["beta", "gamma"])).toEqual(["alpha", "beta", "gamma"])
    })
})
