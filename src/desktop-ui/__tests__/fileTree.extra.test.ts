import { describe, expect, it } from "vitest"
import {
    findFile,
    findParentFolder,
    flattenFiles,
    getFileExtension,
    getFilePath,
    getFolderChildren,
    inferFileKind,
    listFiles,
    normalizeFileTree,
    resolveFileSource,
    searchFiles,
    sortFiles,
    walkFolders,
} from "../fileTree"

describe("fileTree extras", () => {
    const tree = normalizeFileTree([
        {
            name: "Projects",
            children: [
                { name: "Readme.md", content: "# Hello" },
                {
                    name: "Assets",
                    children: [{ name: "Preview.png", url: "/preview.png" }],
                },
            ],
        },
        { name: "todo.txt", content: "Buy milk" },
    ])

    it("infers fallback kinds and edge cases", () => {
        expect(inferFileKind("notes")).toBe("text")
        expect(inferFileKind("song.MP3")).toBe("audio")
        expect(inferFileKind("doc", "text/markdown")).toBe("markdown")
        expect(inferFileKind("plain", "text/plain")).toBe("text")
        expect(inferFileKind("photo", "image/jpeg")).toBe("image")
        expect(inferFileKind("clip", "audio/wav")).toBe("audio")
        expect(inferFileKind("anon", undefined, "https://posthog.com")).toBe("url")
    })

    it("findFile traverses nested folders", () => {
        expect(findFile(tree, "projects/assets/preview-png")?.name).toBe("Preview.png")
        expect(findFile(tree, "missing")).toBeUndefined()
    })

    it("findParentFolder returns the immediate parent, or undefined for roots", () => {
        expect(findParentFolder(tree, "projects/assets/preview-png")?.name).toBe("Assets")
        expect(findParentFolder(tree, "todo-txt")).toBeUndefined()
    })

    it("getFilePath returns the full ancestry chain", () => {
        const path = getFilePath(tree, "projects/assets/preview-png").map((file) => file.name)
        expect(path).toEqual(["Projects", "Assets", "Preview.png"])
        expect(getFilePath(tree, "nope")).toEqual([])
    })

    it("getFolderChildren returns root files when no folder is given", () => {
        expect(getFolderChildren(tree).map((file) => file.name)).toEqual(["Projects", "todo.txt"])
        expect(getFolderChildren(tree, "projects").map((file) => file.name)).toEqual(["Readme.md", "Assets"])
        expect(getFolderChildren(tree, "todo-txt")).toEqual([])
    })

    it("listFiles returns either the direct or recursive children", () => {
        expect(listFiles(tree, { folderId: "projects" }).map((file) => file.name)).toEqual(["Readme.md", "Assets"])
        expect(listFiles(tree, { folderId: "projects", recursive: true }).map((file) => file.name)).toEqual([
            "Readme.md",
            "Assets",
            "Preview.png",
        ])
    })

    it("walkFolders and flattenFiles return the expected sets", () => {
        expect(walkFolders(tree).map((file) => file.name)).toEqual(["Projects", "Assets"])
        expect(flattenFiles(tree).map((file) => file.name)).toEqual([
            "Projects",
            "Readme.md",
            "Assets",
            "Preview.png",
            "todo.txt",
        ])
    })

    it("getFileExtension falls back to the file kind", () => {
        const folder = tree[0]
        const readme = folder.children![0]
        expect(getFileExtension(readme)).toBe("md")
        expect(getFileExtension(folder)).toBe("folder")
    })

    it("searchFiles is empty for empty queries", () => {
        expect(searchFiles(tree, "  ")).toEqual([])
    })

    it("sortFiles handles already sorted input", () => {
        expect(sortFiles([]).length).toBe(0)
    })

    it("resolveFileSource accepts arrays, factories, and loader objects", async () => {
        const arr = await resolveFileSource([{ name: "a.txt" }])
        expect(arr[0].name).toBe("a.txt")

        const fn = await resolveFileSource(() => [{ name: "b.txt" }])
        expect(fn[0].name).toBe("b.txt")

        const loader = await resolveFileSource({ load: async () => [{ name: "c.txt" }] })
        expect(loader[0].name).toBe("c.txt")
    })
})
