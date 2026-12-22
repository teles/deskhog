import { splitTopLevel } from "./css"

/** An sRGB color: channels from 0 to 255, alpha from 0 to 1. */
export interface Rgba {
    r: number
    g: number
    b: number
    a: number
}

const named: Record<string, Rgba> = {
    black: { r: 0, g: 0, b: 0, a: 1 },
    white: { r: 255, g: 255, b: 255, a: 1 },
    transparent: { r: 0, g: 0, b: 0, a: 0 },
}

function parseHex(hex: string): Rgba | undefined {
    const digits = hex.slice(1)
    const expanded = digits.length <= 4 ? [...digits].map((digit) => digit + digit).join("") : digits
    if (![6, 8].includes(expanded.length)) return undefined
    const channel = (index: number) => parseInt(expanded.slice(index, index + 2), 16)
    return { r: channel(0), g: channel(2), b: channel(4), a: expanded.length === 8 ? channel(6) / 255 : 1 }
}

function parseRgb(args: string): Rgba | undefined {
    const parts = args.split(/[\s,/]+/).filter(Boolean)
    if (parts.length < 3) return undefined
    const channel = (part: string) => (part.endsWith("%") ? (parseFloat(part) / 100) * 255 : parseFloat(part))
    const alpha =
        parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])
    return { r: channel(parts[0]), g: channel(parts[1]), b: channel(parts[2]), a: alpha }
}

/** `color-mix(in srgb, A p%, B q%)`, interpolated with premultiplied alpha as CSS Color 4 specifies. */
function parseColorMix(args: string): Rgba | undefined {
    const [space, ...stops] = splitTopLevel(args, ",")
    if (space !== "in srgb" || stops.length !== 2) return undefined

    const parsed = stops.map((stop) => {
        const match = /^(.*?)\s+(-?[\d.]+)%$/.exec(stop) ?? /^(-?[\d.]+)%\s+(.*)$/.exec(stop)
        if (!match) return { color: parseColor(stop), percent: undefined as number | undefined }
        const [color, percent] = /%$/.test(stop) ? [match[1], match[2]] : [match[2], match[1]]
        return { color: parseColor(color), percent: parseFloat(percent) }
    })
    const [first, second] = parsed
    if (!first.color || !second.color) return undefined

    let p1 = first.percent
    let p2 = second.percent
    if (p1 === undefined && p2 === undefined) p1 = p2 = 50
    else if (p1 === undefined) p1 = 100 - (p2 as number)
    else if (p2 === undefined) p2 = 100 - p1
    const total = (p1 as number) + (p2 as number)
    const w1 = (p1 as number) / total
    const w2 = (p2 as number) / total
    const alphaScale = Math.min(total, 100) / 100

    const alpha = first.color.a * w1 + second.color.a * w2
    if (alpha === 0) return { ...named.transparent }
    const mix = (key: "r" | "g" | "b") =>
        (first.color![key] * first.color!.a * w1 + second.color![key] * second.color!.a * w2) / alpha
    return { r: mix("r"), g: mix("g"), b: mix("b"), a: alpha * alphaScale }
}

/** Parses one color value: hex, rgb()/rgba(), color-mix() in sRGB, black, white, or transparent. */
export function parseColor(value: string): Rgba | undefined {
    const trimmed = value.trim().toLowerCase()
    if (trimmed in named) return { ...named[trimmed] }
    if (/^#[0-9a-f]+$/.test(trimmed)) return parseHex(trimmed)
    const fn = /^(rgba?|color-mix)\(([\s\S]*)\)$/.exec(trimmed)
    if (!fn) return undefined
    return fn[1] === "color-mix" ? parseColorMix(fn[2]) : parseRgb(fn[2])
}

/** Finds the end of the parenthesized group that starts at `open`. */
function closingParen(value: string, open: number) {
    let depth = 0
    for (let index = open; index < value.length; index += 1) {
        if (value[index] === "(") depth += 1
        else if (value[index] === ")" && --depth === 0) return index
    }
    return value.length - 1
}

/**
 * Every color a background value can paint: gradient stops, colors inside SVG data URLs, and plain colors.
 * Returns an empty list for `none`, images without colors, and values with no color at all.
 */
export function colorsIn(value: string): Rgba[] {
    const colors: Rgba[] = []
    const pattern = /#[0-9a-f]{3,8}\b|\b(?:rgba?|color-mix)\(|\burl\(|(?<![\w-])(?:black|white|transparent)(?![\w-])/gi
    let match: RegExpExecArray | null

    while ((match = pattern.exec(value))) {
        const token = match[0].toLowerCase()
        if (token === "url(") {
            const end = closingParen(value, match.index + 3)
            let inner = value.slice(match.index + 4, end)
            try {
                inner = decodeURIComponent(inner)
            } catch {
                // Not URI-encoded; scan it as it is.
            }
            colors.push(...colorsIn(inner))
            pattern.lastIndex = end + 1
        } else if (token.endsWith("(")) {
            const open = match.index + token.length - 1
            const end = closingParen(value, open)
            const color = parseColor(value.slice(match.index, end + 1))
            if (color) colors.push(color)
            pattern.lastIndex = end + 1
        } else {
            const color = parseColor(token)
            if (color) colors.push(color)
        }
    }

    return colors
}

/** Paints `top` over `bottom`. */
export function composite(top: Rgba, bottom: Rgba): Rgba {
    const alpha = top.a + bottom.a * (1 - top.a)
    if (alpha === 0) return { ...named.transparent }
    const channel = (key: "r" | "g" | "b") => (top[key] * top.a + bottom[key] * bottom.a * (1 - top.a)) / alpha
    return { r: channel("r"), g: channel("g"), b: channel("b"), a: alpha }
}

function luminance({ r, g, b }: Rgba) {
    const linear = (channel: number) => {
        const value = channel / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** WCAG 2 contrast ratio of two opaque colors, from 1 to 21. */
export function contrastRatio(a: Rgba, b: Rgba) {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (light + 0.05) / (dark + 0.05)
}

export function toHex({ r, g, b, a }: Rgba) {
    const hex = [r, g, b].map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")
    return a < 1
        ? `#${hex}${Math.round(a * 255)
              .toString(16)
              .padStart(2, "0")}`
        : `#${hex}`
}

/** Where text sits inside a box with a vertical gradient: the middle band, from 30% to 70% of its height. */
const textBand = [30, 50, 70]

function mix(a: Rgba, b: Rgba, weight: number): Rgba {
    const alpha = a.a * (1 - weight) + b.a * weight
    if (alpha === 0) return { ...named.transparent }
    const channel = (key: "r" | "g" | "b") => (a[key] * a.a * (1 - weight) + b[key] * b.a * weight) / alpha
    return { r: channel("r"), g: channel("g"), b: channel("b"), a: alpha }
}

/** Splits a gradient stop such as `rgba(0, 0, 0, 0.5) 20% 40%` into its color and positions in percent. */
function parseStop(stop: string): Array<{ color: Rgba; position?: number }> {
    const fn = /^(rgba?|color-mix)\(/i.exec(stop)
    const end = fn ? closingParen(stop, fn[0].length - 1) + 1 : stop.search(/\s|$/)
    const color = parseColor(stop.slice(0, end))
    if (!color) return []
    const positions = stop
        .slice(end)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((position) => (position.endsWith("%") ? parseFloat(position) : parseFloat(position) === 0 ? 0 : NaN))
    if (positions.length === 0) return [{ color }]
    return positions.map((position) => ({ color, position: Number.isNaN(position) ? undefined : position }))
}

/** The colors of a vertical `linear-gradient()` across the text band, or undefined for other gradients. */
function verticalGradientBand(layer: string): Rgba[] | undefined {
    const match = /^linear-gradient\(([\s\S]*)\)$/i.exec(layer.trim())
    if (!match) return undefined
    const args = splitTopLevel(match[1], ",")
    const direction = /^(to\s|[-\d.]+(deg|turn|rad|grad)\b)/i.test(args[0]) ? args.shift()! : "to bottom"
    if (!/^(to (bottom|top)|-?(0|180|360)deg|0turn|0\.5turn)$/i.test(direction.trim())) return undefined

    const stops = args.flatMap(parseStop)
    if (stops.length < 2) return undefined
    stops[0].position ??= 0
    stops[stops.length - 1].position ??= 100
    for (let index = 1; index < stops.length; index += 1) {
        const previous = stops[index - 1].position as number
        if (stops[index].position === undefined) {
            const next = stops.findIndex((stop, candidate) => candidate > index && stop.position !== undefined)
            const nextPosition = stops[next].position as number
            stops[index].position = previous + (nextPosition - previous) / (next - index + 1)
        }
        stops[index].position = Math.max(stops[index].position as number, previous)
    }

    return textBand.map((at) => {
        const after = stops.findIndex((stop) => (stop.position as number) >= at)
        if (after <= 0) return stops[after === -1 ? stops.length - 1 : 0].color
        const before = stops[after - 1]
        const span = (stops[after].position as number) - (before.position as number)
        return mix(before.color, stops[after].color, span === 0 ? 1 : (at - (before.position as number)) / span)
    })
}

function unique(colors: Rgba[]) {
    const seen = new Map<string, Rgba>()
    for (const color of colors) seen.set(toHex(color), color)
    return [...seen.values()]
}

/**
 * The colors a `background` value can show, with its comma-separated layers painted from the bottom up.
 * With `textBand`, a vertical linear gradient counts only across the middle of its box, where text sits;
 * otherwise every stop counts, as for a wallpaper that may lie under any part of a surface.
 */
export function paint(value: string, options: { textBand?: boolean } = {}): Rgba[] {
    return splitTopLevel(value, ",").reduceRight<Rgba[]>((under, layer) => {
        const colors = unique((options.textBand && verticalGradientBand(layer)) || colorsIn(layer))
        if (colors.length === 0) return under
        if (under.length === 0) return colors
        return unique(colors.flatMap((top) => under.map((bottom) => composite(top, bottom))))
    }, [])
}
