import { describe, expect, it } from "vitest"
import source from "../styles.css?raw"
import { desktopThemes, retroTheme } from "../themes"
import aeroSource from "../themes/aero.css?raw"
import bevelSource from "../themes/bevel.css?raw"
import bitmapSource from "../themes/bitmap.css?raw"
import flatSource from "../themes/flat.css?raw"
import terminalSource from "../themes/terminal.css?raw"

const stripComments = (value: string) => value.replace(/\/\*[\s\S]*?\*\//g, "")
const css = stripComments(source)
const themeSources: Record<string, string> = {
    aero: aeroSource,
    bevel: bevelSource,
    bitmap: bitmapSource,
    flat: flatSource,
    terminal: terminalSource,
}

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

/** Theme rules, looking inside `@media` and `@supports`. `@keyframes` blocks are returned as they are. */
function themeRules(source: string): Array<{ prelude: string; body: string }> {
    return topLevelBlocks(source).flatMap((block) =>
        /^@(media|supports)\b/.test(block.prelude) ? themeRules(block.body) : [block]
    )
}

const baseTokenPreludes = [":where(:root)", ':where(:root[data-desktop-color-scheme="dark"])']
const tokenPreludes = new Set([...baseTokenPreludes, "@theme inline"])
const blocks = topLevelBlocks(css)
const componentBlocks = blocks.filter((block) => !tokenPreludes.has(block.prelude))

const rawColor =
    /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|(?<![\w-])(?:white|black)(?![\w-])|-(?:white|black)\b|-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/i

function rawColorDeclarations(componentRules: Array<{ prelude: string; body: string }>) {
    return componentRules.flatMap((block) =>
        block.body
            .split(/[;\n]/)
            .map((declaration) => declaration.trim())
            .filter((declaration) => rawColor.test(declaration))
            .map((declaration) => `${block.prelude} { ${declaration} }`)
    )
}

describe("styles.css", () => {
    it("defines the base design tokens for both color schemes", () => {
        for (const prelude of baseTokenPreludes) {
            expect(blocks.some((block) => block.prelude === prelude)).toBe(true)
        }
    })

    it("keeps raw colors out of component rules", () => {
        expect(rawColorDeclarations(componentBlocks)).toEqual([])
    })

    it("expresses color scheme differences only through tokens", () => {
        const schemeSelectors = componentBlocks.filter((block) => block.prelude.includes("data-desktop-color-scheme"))
        expect(schemeSelectors.map((block) => block.prelude)).toEqual([])
    })
})

describe("theme stylesheets", () => {
    const cssThemes = desktopThemes.filter((theme) => theme !== retroTheme)

    it("ships a stylesheet for every built-in theme except the base one", () => {
        expect(Object.keys(themeSources).sort()).toEqual(cssThemes.map((theme) => theme.id).sort())
        for (const theme of cssThemes) {
            expect(css).toContain(`@import "./themes/${theme.id}.css"`)
        }
    })

    for (const [id, themeSource] of Object.entries(themeSources)) {
        const scope = `:root[data-desktop-theme="${id}"]`
        const keyframesPrefix = `@keyframes desktop-ui-${id}-`
        const allBlocks = themeRules(stripComments(themeSource))
        const themeBlocks = allBlocks.filter((block) => !block.prelude.startsWith("@keyframes"))
        const themeTokenPreludes = new Set([scope, `${scope}[data-desktop-color-scheme="dark"]`])

        it(`prefixes ${id} keyframes with the theme id`, () => {
            const keyframes = allBlocks.filter((block) => block.prelude.startsWith("@keyframes"))
            expect(keyframes.filter((block) => !block.prelude.startsWith(keyframesPrefix))).toEqual([])
            expect(rawColorDeclarations(keyframes)).toEqual([])
        })

        it(`scopes every ${id} rule to the theme`, () => {
            const unscoped = themeBlocks
                .flatMap((block) => block.prelude.split(","))
                .map((selector) => selector.trim())
                .filter((selector) => !selector.startsWith(scope))
            expect(unscoped).toEqual([])
        })

        it(`keeps raw colors in the ${id} token blocks`, () => {
            const slotRules = themeBlocks.filter((block) => !themeTokenPreludes.has(block.prelude))
            expect(rawColorDeclarations(slotRules)).toEqual([])
        })
    }
})
