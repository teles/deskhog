import { describe, expect, it } from "vitest"
import { buildDesktopFileTree, markdownToDesktopFile, parseFrontmatter } from "../content"

describe("content helpers", () => {
    it("parses simple markdown frontmatter", () => {
        const parsed = parseFrontmatter(`---
id: hello
name: Hello.md
order: 2
showOnDesktop: false
---

# Hello`)

        expect(parsed.attributes).toMatchObject({
            id: "hello",
            name: "Hello.md",
            order: 2,
            showOnDesktop: false,
        })
        expect(parsed.body).toBe("# Hello")
    })

    it("converts markdown to a desktop file definition", () => {
        const file = markdownToDesktopFile(
            `---
name: Guide.md
icon: file
---

# Guide`,
            "docs/guide.md"
        )

        expect(file).toMatchObject({
            name: "Guide.md",
            kind: "markdown",
            icon: "file",
            folder: ["Docs"],
            content: "# Guide",
        })
    })

    it("builds a folder tree from flat file definitions", () => {
        const files = buildDesktopFileTree([
            { id: "a", name: "A.md", kind: "markdown", folder: "Docs", content: "A" },
            { id: "b", name: "B.md", kind: "markdown", folder: "Docs/Nested", content: "B" },
        ])

        expect(files).toHaveLength(1)
        expect(files[0]).toMatchObject({ name: "Docs", kind: "folder" })
        expect(files[0].children?.[0]).toMatchObject({ name: "A.md" })
        expect(files[0].children?.[1]).toMatchObject({ name: "Nested", kind: "folder" })
    })
})
