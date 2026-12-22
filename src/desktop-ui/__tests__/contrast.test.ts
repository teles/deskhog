import { describe, expect, it } from "vitest"
import { desktopThemes } from "../themes"
import type { DesktopColorScheme, DesktopThemeDefinition } from "../types"
import { desktopWallpapers, resolveWallpaperBackground } from "../wallpapers"
import { composite, contrastRatio, paint, parseColor, toHex, type Rgba } from "./support/color"
import {
    baseCss,
    baseTokenPreludes,
    customProperties,
    splitTopLevel,
    themeScope,
    themeSources,
    topLevelBlocks,
} from "./support/css"

/**
 * WCAG 2.2 AA: 4.5:1 for text, 3:1 for icons and other graphics that identify a control (1.4.11). Text
 * here is 11–14px, so the large-text exception never applies.
 */
const TEXT = 4.5
const GRAPHIC = 3

/** What lies under a surface when nothing else is listed: the wallpaper, as its colors. */
const WALLPAPER = "wallpaper"

interface Pair {
    /** Where the pair appears. */
    name: string
    /** The text or glyph color: a token name or a CSS color expression. */
    text: string
    /** What `currentColor` means for this text. Defaults to `--desktop-text`. */
    inherits?: string
    /**
     * A `text-shadow` that outlines the text. Its color counts as a halo between the text and the layers below,
     * as WCAG allows for outlined text.
     */
    halo?: string
    /** Background layers from top to bottom, ending with an opaque surface or `WALLPAPER`. */
    on: string[]
    min: number
}

const baseBlocks = topLevelBlocks(baseCss)

/** A declaration from a component rule in styles.css, so pairs follow the stylesheet. */
function ruleValue(selector: string, property: string) {
    const block = baseBlocks.find((candidate) => candidate.prelude === selector)
    const declaration = block && splitTopLevel(block.body, ";").find((line) => line.startsWith(`${property}:`))
    if (!declaration) throw new Error(`No ${property} in ${selector}`)
    return declaration
        .slice(property.length + 1)
        .replace(/\s+/g, " ")
        .trim()
}

const windowBody = ["--desktop-window-body-bg", "--desktop-window-bg", WALLPAPER]
const menu = ["--desktop-panel", WALLPAPER]
const taskbar = ["--desktop-taskbar-bg", WALLPAPER]
const websitePage = ["--desktop-website-bg", "--desktop-bg"]
const websiteSection = ["--desktop-website-section-bg", ...websitePage]
const titlebar = ["--desktop-title-bg", "--desktop-titlebar-pattern", "--desktop-titlebar-bg", "--desktop-window-bg"]
const widget = ["--desktop-widget-bg", WALLPAPER]
const mobileSearch = [ruleValue(".desktop-ui__mobile-spotlight", "background"), WALLPAPER]

const pairs: Pair[] = [
    // Menu bar
    { name: "menu bar text", text: "--desktop-text", on: taskbar, min: TEXT },
    { name: "menu bar button", text: "--desktop-text", on: ["--desktop-button-bg", ...taskbar], min: TEXT },
    { name: "brand", text: "--desktop-brand-text", on: ["--desktop-brand", ...taskbar], min: TEXT },
    { name: "Wi-Fi icon", text: "--desktop-accent", on: taskbar, min: GRAPHIC },
    { name: "Wi-Fi off icon", text: "--desktop-danger", on: taskbar, min: GRAPHIC },
    { name: "fullscreen icon", text: "--desktop-muted", on: taskbar, min: GRAPHIC },

    // Keyboard focus
    { name: "focus ring on the menu bar", text: "--desktop-focus-ring", on: taskbar, min: GRAPHIC },
    { name: "focus ring in a window", text: "--desktop-focus-ring", on: windowBody, min: GRAPHIC },

    // Menus and selection
    { name: "menu item", text: "--desktop-text", on: menu, min: TEXT },
    { name: "danger menu item", text: "--desktop-danger", on: menu, min: TEXT },
    {
        name: "selected menu item",
        text: "--desktop-selection-text",
        on: ["--desktop-selection-bg", ...menu],
        min: TEXT,
    },

    // Windows
    { name: "active title", text: "--desktop-titlebar-text", on: [...titlebar, WALLPAPER], min: TEXT },
    {
        name: "inactive title",
        text: "--desktop-titlebar-text-inactive",
        on: [
            "--desktop-title-bg",
            "--desktop-titlebar-pattern-inactive",
            "--desktop-titlebar-bg-inactive",
            "--desktop-window-bg",
            WALLPAPER,
        ],
        min: TEXT,
    },
    {
        name: "window control",
        text: "--desktop-control-text",
        inherits: "--desktop-titlebar-text",
        on: ["--desktop-control-bg", "--desktop-titlebar-bg", "--desktop-window-bg", WALLPAPER],
        min: GRAPHIC,
    },
    {
        name: "close control",
        text: "--desktop-control-close-text",
        inherits: "--desktop-titlebar-text",
        on: ["--desktop-control-close-bg", "--desktop-titlebar-bg", "--desktop-window-bg", WALLPAPER],
        min: GRAPHIC,
    },
    { name: "window text", text: "--desktop-text", on: windowBody, min: TEXT },
    { name: "window secondary text", text: "--desktop-muted", on: windowBody, min: TEXT },
    { name: "button", text: "--desktop-text", on: ["--desktop-button-bg", ...windowBody], min: TEXT },
    { name: "hovered button", text: "--desktop-text", on: ["--desktop-button-bg-hover", ...windowBody], min: TEXT },
    {
        name: "primary button",
        text: "--desktop-button-primary-text",
        on: ["--desktop-button-primary-bg", ...windowBody],
        min: TEXT,
    },
    { name: "selected row", text: "--desktop-text", on: ["--desktop-accent-soft", ...windowBody], min: TEXT },
    {
        name: "selected row secondary text",
        text: "--desktop-muted",
        on: ["--desktop-accent-soft", ...windowBody],
        min: TEXT,
    },
    { name: "option card", text: "--desktop-text", on: ["--desktop-bg-soft", ...windowBody], min: TEXT },
    {
        name: "option card secondary text",
        text: "--desktop-muted",
        on: ["--desktop-bg-soft", ...windowBody],
        min: TEXT,
    },
    { name: "badge", text: "--desktop-danger-text", on: ["--desktop-danger", ...windowBody], min: TEXT },

    // Desktop icons
    { name: "icon label", text: "--desktop-icon-label-text", on: ["--desktop-icon-label-bg", WALLPAPER], min: TEXT },
    {
        name: "selected icon label",
        text: "--desktop-icon-label-text-selected",
        on: ["--desktop-icon-label-bg-selected", WALLPAPER],
        min: TEXT,
    },

    // Widgets
    {
        name: "widget title",
        text: "--desktop-widget-titlebar-text",
        on: [
            "--desktop-title-bg",
            "--desktop-widget-titlebar-pattern",
            "--desktop-widget-titlebar-bg",
            "--desktop-widget-bg",
            WALLPAPER,
        ],
        min: TEXT,
    },
    { name: "widget text", text: "--desktop-text", on: widget, min: TEXT },
    { name: "widget secondary text", text: "--desktop-muted", on: widget, min: TEXT },

    // Mobile
    { name: "mobile search", text: "--desktop-text", on: mobileSearch, min: TEXT },
    {
        name: "mobile search placeholder",
        text: ruleValue(".desktop-ui__mobile-spotlight input::placeholder", "color"),
        on: mobileSearch,
        min: TEXT,
    },
    {
        name: "mobile search clear button",
        text: ruleValue(".desktop-ui__mobile-spotlight-clear", "color"),
        on: [ruleValue(".desktop-ui__mobile-spotlight-clear", "background"), ...mobileSearch],
        min: GRAPHIC,
    },
    {
        name: "mobile status button",
        text: ruleValue(".desktop-ui__mobile-status-button", "color"),
        on: [ruleValue(".desktop-ui__mobile-status-button", "background"), WALLPAPER],
        min: TEXT,
    },
    {
        name: "mobile window title",
        text: "--desktop-text",
        on: [ruleValue(".desktop-ui__mobile-window-title-bar", "background"), "--desktop-panel-strong"],
        min: TEXT,
    },
    { name: "mobile sheet secondary text", text: "--desktop-muted", on: menu, min: TEXT },
    {
        name: "mobile launcher label",
        text: "--desktop-icon-label-text",
        halo: "--desktop-mobile-label-shadow",
        on: [WALLPAPER],
        min: TEXT,
    },
    {
        name: "mobile status bar",
        text: ruleValue(".desktop-ui__mobile-status-bar", "color"),
        halo: ruleValue(".desktop-ui__mobile-status-bar", "text-shadow"),
        on: [WALLPAPER],
        min: TEXT,
    },

    // Website view
    { name: "website header", text: "--desktop-text", on: ["--desktop-taskbar-bg", ...websitePage], min: TEXT },
    { name: "website footer", text: "--desktop-muted", on: ["--desktop-taskbar-bg", ...websitePage], min: TEXT },
    { name: "website section title", text: "--desktop-text", on: websitePage, min: TEXT },
    { name: "website section", text: "--desktop-text", on: websiteSection, min: TEXT },
    { name: "website secondary text", text: "--desktop-muted", on: websiteSection, min: TEXT },
    { name: "website hero title", text: "--desktop-text", on: ["--desktop-website-section-bg", WALLPAPER], min: TEXT },
    { name: "website tagline", text: "--desktop-muted", on: ["--desktop-website-section-bg", WALLPAPER], min: TEXT },
]

/** The tokens in effect for a theme and color scheme, applied in cascade order. */
function themeTokens(themeId: string, scheme: DesktopColorScheme) {
    const tokens = new Map<string, string>()
    const apply = (blocks: ReturnType<typeof topLevelBlocks>, prelude: string) => {
        for (const block of blocks.filter((candidate) => candidate.prelude === prelude)) {
            for (const [name, value] of customProperties(block.body)) tokens.set(name, value)
        }
    }

    apply(baseBlocks, baseTokenPreludes[0])
    if (scheme === "dark") apply(baseBlocks, baseTokenPreludes[1])

    const themeSource = themeSources[themeId]
    if (themeSource) {
        const themeBlocks = topLevelBlocks(themeSource)
        apply(themeBlocks, themeScope(themeId))
        if (scheme === "dark") apply(themeBlocks, `${themeScope(themeId)}[data-desktop-color-scheme="dark"]`)
    }

    return tokens
}

/** Replaces every `var()` with its token value or fallback. */
function resolveVars(value: string, tokens: Map<string, string>, depth = 0): string {
    if (depth > 20) throw new Error(`var() cycle in ${value}`)
    const start = value.indexOf("var(")
    if (start === -1) return value

    let level = 0
    let end = start + 3
    for (; end < value.length; end += 1) {
        if (value[end] === "(") level += 1
        else if (value[end] === ")" && --level === 0) break
    }

    const inner = value.slice(start + 4, end)
    const comma = inner.indexOf(",")
    const name = (comma === -1 ? inner : inner.slice(0, comma)).trim()
    const fallback = comma === -1 ? "" : inner.slice(comma + 1).trim()
    const replacement = tokens.has(name) ? resolveVars(tokens.get(name)!, tokens, depth + 1) : fallback
    return resolveVars(value.slice(0, start) + replacement + value.slice(end + 1), tokens, depth + 1)
}

function resolveLayer(layer: string, tokens: Map<string, string>) {
    return resolveVars(layer.startsWith("--") ? `var(${layer})` : layer, tokens)
}

/**
 * Every color the theme's wallpapers can show under a surface. Photos have no known colors; their fallback color
 * stands in for them.
 */
function wallpaperColors(theme: DesktopThemeDefinition, scheme: DesktopColorScheme, tokens: Map<string, string>) {
    const colors = (theme.wallpapers ?? desktopWallpapers).flatMap((wallpaper) =>
        paint(resolveVars(resolveWallpaperBackground(wallpaper, scheme) ?? "var(--desktop-bg)", tokens))
    )
    return colors.length > 0 ? colors : paint(resolveLayer("--desktop-bg", tokens))
}

/** Every color the layers can show, painted from the bottom up. */
function backgrounds(layers: string[], wallpaper: Rgba[], tokens: Map<string, string>): Rgba[] {
    return layers.reduceRight<Rgba[]>((under, layer) => {
        const colors = layer === WALLPAPER ? wallpaper : paint(resolveLayer(layer, tokens), { textBand: true })
        if (colors.length === 0) return under
        if (under.length === 0) return colors
        return colors.flatMap((top) => under.map((bottom) => composite(top, bottom)))
    }, [])
}

interface Measurement {
    ratio: number
    text: string
    background: string
}

function measure(pair: Pair, theme: DesktopThemeDefinition, scheme: DesktopColorScheme): Measurement {
    const tokens = themeTokens(theme.id, scheme)
    const textValue = resolveLayer(pair.text, tokens).replace(
        /\bcurrentcolor\b/gi,
        resolveLayer(pair.inherits ?? "--desktop-text", tokens)
    )
    const text = parseColor(textValue)
    if (!text) throw new Error(`${theme.id}/${scheme} ${pair.name}: cannot parse ${textValue}`)

    const halo = pair.halo ? paint(resolveLayer(pair.halo, tokens))[0] : undefined
    const layers = halo ? [toHex(halo), ...pair.on] : pair.on
    const surfaces = backgrounds(layers, wallpaperColors(theme, scheme, tokens), tokens)
    if (surfaces.length === 0) throw new Error(`${theme.id}/${scheme} ${pair.name}: no background colors`)

    return surfaces
        .map((surface) => {
            const opaque = composite(surface, { r: 255, g: 255, b: 255, a: 1 })
            const ink = composite(text, opaque)
            return { ratio: contrastRatio(ink, opaque), text: toHex(ink), background: toHex(opaque) }
        })
        .reduce((worst, current) => (current.ratio < worst.ratio ? current : worst))
}

/** Run with CONTRAST_REPORT=1 to print every measurement. */
const report = Boolean(
    (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.CONTRAST_REPORT
)

const variants = desktopThemes.flatMap((theme) => theme.colorSchemes.map((scheme) => ({ theme, scheme })))

describe("theme contrast", () => {
    if (report) {
        it("prints every measurement", () => {
            for (const { theme, scheme } of variants) {
                const rows = pairs.map((pair) => {
                    const { ratio, text, background } = measure(pair, theme, scheme)
                    const flag = ratio < pair.min ? "  FAIL" : ""
                    return `  ${pair.name.padEnd(30)} ${ratio.toFixed(2).padStart(5)}  ${text} on ${background}${flag}`
                })
                console.log(`${theme.id}/${scheme}\n${rows.join("\n")}`)
            }
        })
    }

    for (const { theme, scheme } of variants) {
        it(`meets WCAG AA in ${theme.label} (${scheme})`, () => {
            const failures = pairs.flatMap((pair) => {
                const { ratio, text, background } = measure(pair, theme, scheme)
                return ratio < pair.min
                    ? [`${pair.name}: ${ratio.toFixed(2)} < ${pair.min} (${text} on ${background})`]
                    : []
            })
            expect(failures).toEqual([])
        })
    }
})
