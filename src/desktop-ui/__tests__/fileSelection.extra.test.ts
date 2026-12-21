import { describe, expect, it } from "vitest"
import { mergeFileSelection, toggleFileSelection, uniqueSelection } from "../fileSelection"

describe("fileSelection extras", () => {
    it("uniqueSelection deduplicates while preserving order", () => {
        expect(uniqueSelection(["a", "b", "a", "c", "b"])).toEqual(["a", "b", "c"])
    })

    it("toggleFileSelection on empty selection", () => {
        expect(toggleFileSelection([], "a")).toEqual(["a"])
    })

    it("mergeFileSelection handles disjoint inputs", () => {
        expect(mergeFileSelection([], ["a", "b"])).toEqual(["a", "b"])
        expect(mergeFileSelection(["a"], [])).toEqual(["a"])
    })
})
