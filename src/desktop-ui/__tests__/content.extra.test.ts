import { describe, expect, it } from "vitest"
import { buildDesktopFileTree, markdownToDesktopFile, parseFrontmatter } from "../content"

describe("content extras", () => {
    it("returns the original body when there is no frontmatter", () => {
        const parsed = parseFrontmatter("Hello world")
        expect(parsed.attributes).toEqual({})
        expect(parsed.body).toBe("Hello world")
    })

    it("returns the source when the frontmatter fence is not closed", () => {
        const parsed = parseFrontmatter("---\nname: Foo\n# never closed")
        expect(parsed.attributes).toEqual({})
        expect(parsed.body.startsWith("---")).toBe(true)
    })

    it("parses booleans, numbers, null and arrays", () => {
        const parsed = parseFrontmatter(`---
flag: true
disabled: false
count: 3
ratio: 1.5
nothing: null
tags: [one, two, three]
empty: []
---

body`)

        expect(parsed.attributes).toMatchObject({
            flag: true,
            disabled: false,
            count: 3,
            ratio: 1.5,
            nothing: null,
            tags: ["one", "two", "three"],
            empty: [],
        })
        expect(parsed.body).toBe("body")
    })

    it("ignores comment lines and lines without a colon", () => {
        const parsed = parseFrontmatter(`---
# comment
name: Hello
not-a-pair
---

body`)
        expect(parsed.attributes).toEqual({ name: "Hello" })
    })

    it("normalizes CRLF line endings", () => {
        const parsed = parseFrontmatter("---\r\nname: Foo\r\n---\r\n\r\nbody")
        expect(parsed.attributes).toEqual({ name: "Foo" })
        expect(parsed.body.trim()).toBe("body")
    })

    it("strips matching surrounding quotes from string values", () => {
        const parsed = parseFrontmatter(`---
name: "Hello"
title: 'World'
---
`)
        expect(parsed.attributes).toMatchObject({ name: "Hello", title: "World" })
    })

    it("derives folder paths from the source path when not declared", () => {
        const file = markdownToDesktopFile("# nope", "items/games/tile-tap.md")
        expect(file.folder).toEqual(["Games"])
    })

    it("supports an explicit folder string and array in frontmatter", () => {
        const fromString = markdownToDesktopFile(`---\nfolder: Top/Inner\n---\nx`, "items/whatever.md")
        const fromArray = markdownToDesktopFile(`---\nfolder: [Apps, Tools]\n---\nx`, "items/whatever.md")
        expect(fromString.folder).toEqual(["Top", "Inner"])
        expect(fromArray.folder).toEqual(["Apps", "Tools"])
    })

    it("does not leak consumed attributes (showOnDesktop) into metadata", () => {
        const file = markdownToDesktopFile(
            `---\nname: Foo\nshowOnDesktop: false\nauthor: Jane\n---\nbody`,
            "items/foo.md"
        )
        expect(file.showOnDesktop).toBe(false)
        expect(file.metadata).toEqual({ author: "Jane" })
    })

    it("buildDesktopFileTree honours order before alphabetical sorting", () => {
        const tree = buildDesktopFileTree([
            { id: "z", name: "Zebra.md", kind: "markdown", order: 1 },
            { id: "a", name: "Alpha.md", kind: "markdown", order: 2 },
            { id: "m", name: "Mango.md", kind: "markdown" },
        ])

        expect(tree.map((file) => file.name)).toEqual(["Zebra.md", "Alpha.md", "Mango.md"])
    })

    it("buildDesktopFileTree creates nested folders and strips registry-only fields", () => {
        const tree = buildDesktopFileTree([{ id: "deep", name: "Deep.md", kind: "markdown", folder: "A/B" }])

        expect(tree).toHaveLength(1)
        const a = tree[0]
        expect(a.name).toBe("A")
        expect("order" in a).toBe(false)
        expect("folder" in a).toBe(false)

        const b = a.children?.[0]
        expect(b?.name).toBe("B")

        const leaf = b?.children?.[0]
        expect(leaf?.name).toBe("Deep.md")
        expect("folder" in (leaf as object)).toBe(false)
    })
})
