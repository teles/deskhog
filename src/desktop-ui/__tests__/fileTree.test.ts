import { describe, expect, it } from "vitest"
import { inferFileKind, normalizeFileTree, searchFiles, sortFiles } from "../fileTree"

describe("fileTree", () => {
    it("normalizes ids and infers file kinds", () => {
        const files = normalizeFileTree([
            {
                name: "Projects",
                children: [
                    { name: "Readme.md", content: "# Hello" },
                    { name: "Preview.png", url: "/preview.png" },
                ],
            },
        ])

        expect(files[0]).toMatchObject({ id: "projects", kind: "folder" })
        expect(files[0].children?.[0]).toMatchObject({ id: "projects/readme-md", kind: "markdown" })
        expect(files[0].children?.[1]).toMatchObject({ id: "projects/preview-png", kind: "image" })
    })

    it("keeps generated ids unique", () => {
        const files = normalizeFileTree([{ name: "Notes.txt" }, { name: "Notes.txt" }])

        expect(files.map((file) => file.id)).toEqual(["notes-txt", "notes-txt-2"])
    })

    it("infers common mime types", () => {
        expect(inferFileKind("report", "application/pdf")).toBe("pdf")
        expect(inferFileKind("clip", "video/mp4")).toBe("video")
        expect(inferFileKind("feed", undefined, "https://example.com")).toBe("url")
    })

    it("searches names, kinds, and metadata", () => {
        const files = normalizeFileTree([
            {
                name: "Docs",
                children: [{ name: "Roadmap.md", metadata: { owner: "Product" } }],
            },
        ])

        expect(searchFiles(files, "product").map((file) => file.name)).toEqual(["Roadmap.md"])
    })

    it("sorts folders before files", () => {
        const files = normalizeFileTree([{ name: "zeta.txt" }, { name: "Alpha", children: [] }])

        expect(sortFiles(files).map((file) => file.name)).toEqual(["Alpha", "zeta.txt"])
    })
})
