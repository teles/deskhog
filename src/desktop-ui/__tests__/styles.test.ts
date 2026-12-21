import { describe, expect, it } from "vitest"
import source from "../styles.css?raw"

const css = source.replace(/\/\*[\s\S]*?\*\//g, "")

/** Splits the stylesheet into top-level blocks: the selector or at-rule prelude and its body. */
function topLevelBlocks(source: string) {
    const blocks: Array<{ prelude: string; body: string }> = []
    let depth = 0
    let start = 0
    let bodyStart = 0

    for (let index = 0; index < source.length; index += 1) {
        const char = source[index]
        if (char === "{") {
            if (depth === 0) bodyStart = index
            depth += 1
        } else if (char === "}") {
            depth -= 1
            if (depth === 0) {
                blocks.push({
                    prelude: source.slice(start, bodyStart).trim(),
                    body: source.slice(bodyStart + 1, index),
                })
                start = index + 1
            }
        } else if (char === ";" && depth === 0) {
            start = index + 1
        }
    }

    return blocks
}

const tokenPreludes = new Set([":root", ':root[data-desktop-color-scheme="dark"]', "@theme inline"])
const blocks = topLevelBlocks(css)
const componentBlocks = blocks.filter((block) => !tokenPreludes.has(block.prelude))

const rawColor =
    /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|(?<![\w-])(?:white|black)(?![\w-])|-(?:white|black)\b|-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/i

describe("styles.css", () => {
    it("defines the design tokens for both color schemes", () => {
        expect(blocks.some((block) => block.prelude === ":root")).toBe(true)
        expect(blocks.some((block) => block.prelude === ':root[data-desktop-color-scheme="dark"]')).toBe(true)
    })

    it("keeps raw colors out of component rules", () => {
        const offenders = componentBlocks.flatMap((block) =>
            block.body
                .split(/[;\n]/)
                .map((declaration) => declaration.trim())
                .filter((declaration) => rawColor.test(declaration))
                .map((declaration) => `${block.prelude} { ${declaration} }`)
        )

        expect(offenders).toEqual([])
    })

    it("expresses color scheme differences only through tokens", () => {
        const schemeSelectors = componentBlocks.filter((block) => block.prelude.includes("data-desktop-color-scheme"))
        expect(schemeSelectors.map((block) => block.prelude)).toEqual([])
    })
})
