import baseSource from "../../styles.css?raw"
import aeroSource from "../../themes/aero.css?raw"
import bevelSource from "../../themes/bevel.css?raw"
import bitmapSource from "../../themes/bitmap.css?raw"
import flatSource from "../../themes/flat.css?raw"
import terminalSource from "../../themes/terminal.css?raw"

export interface CssBlock {
    prelude: string
    body: string
}

export const stripComments = (value: string) => value.replace(/\/\*[\s\S]*?\*\//g, "")

/** The base stylesheet without comments. */
export const baseCss = stripComments(baseSource)

/** Theme stylesheets by theme id, without comments. The base theme (Retro) has none. */
export const themeSources: Record<string, string> = Object.fromEntries(
    Object.entries({
        aero: aeroSource,
        bevel: bevelSource,
        bitmap: bitmapSource,
        flat: flatSource,
        terminal: terminalSource,
    }).map(([id, source]) => [id, stripComments(source)])
)

export const baseTokenPreludes = [":where(:root)", ':where(:root[data-desktop-color-scheme="dark"])']

export const themeScope = (id: string) => `:root[data-desktop-theme="${id}"]`

/** Splits a stylesheet into top-level blocks: the selector or at-rule prelude and its body. */
export function topLevelBlocks(source: string): CssBlock[] {
    const blocks: CssBlock[] = []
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
export function themeRules(source: string): CssBlock[] {
    return topLevelBlocks(source).flatMap((block) =>
        /^@(media|supports)\b/.test(block.prelude) ? themeRules(block.body) : [block]
    )
}

/** Splits `value` on `separator` where it is outside parentheses and quotes. */
export function splitTopLevel(value: string, separator: string): string[] {
    const parts: string[] = []
    let depth = 0
    let quote = ""
    let start = 0

    for (let index = 0; index < value.length; index += 1) {
        const char = value[index]
        if (quote) {
            if (char === quote) quote = ""
        } else if (char === '"' || char === "'") {
            quote = char
        } else if (char === "(") {
            depth += 1
        } else if (char === ")") {
            depth -= 1
        } else if (char === separator && depth === 0) {
            parts.push(value.slice(start, index))
            start = index + 1
        }
    }

    parts.push(value.slice(start))
    return parts.map((part) => part.trim()).filter(Boolean)
}

/** The custom property declarations of a block body, in source order. */
export function customProperties(body: string): Array<[name: string, value: string]> {
    return splitTopLevel(body, ";").flatMap((declaration) => {
        const match = /^(--[\w-]+)\s*:\s*([\s\S]*)$/.exec(declaration)
        return match ? [[match[1], match[2].replace(/\s+/g, " ").trim()] as [string, string]] : []
    })
}
