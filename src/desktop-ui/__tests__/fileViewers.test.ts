import { describe, expect, it } from "vitest"
import { resolveFileViewer } from "../fileViewers"
import type { DesktopFile, DesktopFileViewerDefinition, DesktopFileViewerMap } from "../types"

const TextViewer = () => null
const PdfViewer = () => null
const CsvViewer = () => null
const SvgViewer = () => null

const baseFile = (overrides: Partial<DesktopFile>): DesktopFile => ({
    id: "f",
    name: "file.txt",
    kind: "text",
    ...overrides,
})

describe("resolveFileViewer", () => {
    it("falls back to the viewer map when no registry matches", () => {
        const viewers: DesktopFileViewerMap = { text: TextViewer }
        const file = baseFile({})

        expect(resolveFileViewer(file, viewers)).toBe(TextViewer)
    })

    it("returns undefined when nothing matches", () => {
        const file = baseFile({ kind: "image", name: "photo.png" })
        expect(resolveFileViewer(file, {})).toBeUndefined()
    })

    it("matches a registry entry by kind", () => {
        const registry: DesktopFileViewerDefinition[] = [{ kind: "pdf", component: PdfViewer }]
        const file = baseFile({ kind: "pdf", name: "book.pdf" })

        expect(resolveFileViewer(file, {}, registry)).toBe(PdfViewer)
    })

    it("matches a registry entry by extension (with and without leading dot)", () => {
        const registry: DesktopFileViewerDefinition[] = [{ extension: [".csv", "tsv"], component: CsvViewer }]
        const csv = baseFile({ kind: "text", name: "data.csv" })
        const tsv = baseFile({ kind: "text", name: "data.tsv" })

        expect(resolveFileViewer(csv, {}, registry)).toBe(CsvViewer)
        expect(resolveFileViewer(tsv, {}, registry)).toBe(CsvViewer)
    })

    it("matches a registry entry by mime type", () => {
        const registry: DesktopFileViewerDefinition[] = [{ mimeType: "image/svg+xml", component: SvgViewer }]
        const file = baseFile({ kind: "image", name: "logo", mimeType: "image/svg+xml" })

        expect(resolveFileViewer(file, {}, registry)).toBe(SvgViewer)
    })

    it("supports a mime type predicate", () => {
        const registry: DesktopFileViewerDefinition[] = [
            { mimeType: (mime) => mime?.startsWith("application/json") ?? false, component: TextViewer },
        ]
        const json = baseFile({ kind: "text", name: "data.json", mimeType: "application/json" })
        const other = baseFile({ kind: "text", name: "data.txt", mimeType: "text/plain" })

        expect(resolveFileViewer(json, {}, registry)).toBe(TextViewer)
        expect(resolveFileViewer(other, {}, registry)).toBeUndefined()
    })

    it("prefers the registry over the viewer map when both match", () => {
        const registry: DesktopFileViewerDefinition[] = [{ kind: "text", component: CsvViewer }]
        const viewers: DesktopFileViewerMap = { text: TextViewer }
        const file = baseFile({})

        expect(resolveFileViewer(file, viewers, registry)).toBe(CsvViewer)
    })
})
