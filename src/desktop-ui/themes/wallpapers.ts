import type { DesktopWallpaperDefinition } from "../types"
import { svgDataUrl } from "../wallpapers"

/**
 * A repeating two-color pixel pattern: `rows` are strings of "#" (ink) and "." (paper) pixels. Defaults to
 * one-bit black and white.
 */
function pixelPattern(rows: string[], ink = "#000000", paper = "#ffffff") {
    const pixels = rows.flatMap((row, y) =>
        [...row].flatMap((cell, x) => (cell === "#" ? [`<rect x="${x}" y="${y}" width="1" height="1"/>`] : []))
    )
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${rows[0].length}" height="${rows.length}" shape-rendering="crispEdges">
        <rect width="100%" height="100%" fill="${paper}"/>
        <g fill="${ink}">${pixels.join("")}</g>
    </svg>`
    return `${svgDataUrl(svg)} 0 0 / ${rows[0].length}px ${rows.length}px repeat, ${paper}`
}

export const bitmapWallpapers: DesktopWallpaperDefinition[] = [
    {
        id: "dots",
        label: "Dots",
        description: "Sparse dither.",
        background: pixelPattern(["#...", "....", "..#.", "...."]),
    },
    {
        id: "gray",
        label: "Gray",
        description: "Fifty percent dither.",
        background: pixelPattern(["#.", ".#"]),
    },
    {
        id: "weave",
        label: "Weave",
        description: "Woven diagonal pattern.",
        background: pixelPattern(["#...#...", ".#.#.#.#", "..#...#.", ".#.#.#.#"]),
    },
    {
        id: "paper",
        label: "Paper",
        description: "Plain white.",
        background: "#ffffff",
    },
]

const meadowSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#1c6fd0"/>
            <stop offset=".5" stop-color="#6ab9f0"/>
            <stop offset=".72" stop-color="#d2efff"/>
        </linearGradient>
        <radialGradient id="cloud">
            <stop offset="0" stop-color="#ffffff" stop-opacity=".95"/>
            <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="hill" cx=".45" cy="0" r="1">
            <stop offset="0" stop-color="#b6ec6a"/>
            <stop offset=".45" stop-color="#5dbb2f"/>
            <stop offset="1" stop-color="#2e7d19"/>
        </radialGradient>
        <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#8fd3f5"/>
            <stop offset="1" stop-color="#2a8fd0"/>
        </linearGradient>
        <radialGradient id="bubble" cx=".35" cy=".3">
            <stop offset="0" stop-color="#ffffff" stop-opacity=".9"/>
            <stop offset=".55" stop-color="#ffffff" stop-opacity=".08"/>
            <stop offset="1" stop-color="#ffffff" stop-opacity=".55"/>
        </radialGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#sky)"/>
    <ellipse cx="320" cy="250" rx="300" ry="70" fill="url(#cloud)"/>
    <ellipse cx="1180" cy="180" rx="360" ry="80" fill="url(#cloud)"/>
    <ellipse cx="820" cy="420" rx="420" ry="60" fill="url(#cloud)"/>
    <path d="M0 760Q420 610 860 705T1600 690V1000H0Z" fill="url(#hill)"/>
    <path d="M0 885Q500 850 960 872T1600 860V1000H0Z" fill="url(#lake)"/>
    <g fill="url(#bubble)" stroke="#ffffff" stroke-opacity=".55" stroke-width="2">
        <circle cx="140" cy="560" r="44"/>
        <circle cx="230" cy="640" r="22"/>
        <circle cx="1390" cy="520" r="56"/>
        <circle cx="1490" cy="610" r="26"/>
        <circle cx="980" cy="600" r="18"/>
    </g>
</svg>`

export const aeroWallpapers: DesktopWallpaperDefinition[] = [
    {
        id: "meadow",
        label: "Meadow",
        description: "Blue sky over green hills and a lake.",
        background: `${svgDataUrl(meadowSvg)} center bottom / cover no-repeat, #6ab9f0`,
    },
    {
        id: "aurora-glass",
        label: "Aurora",
        description: "Teal and green light over deep blue.",
        background:
            "radial-gradient(ellipse 60% 45% at 30% 62%, rgba(118, 255, 178, 0.55), transparent 70%), radial-gradient(ellipse 55% 50% at 72% 38%, rgba(64, 196, 255, 0.5), transparent 70%), linear-gradient(160deg, #04263a, #0a5a6e 52%, #0d7a5c)",
    },
    {
        id: "sky",
        label: "Sky",
        description: "Clear gradient sky.",
        background: "linear-gradient(180deg, #1c6fd0 0%, #6ab9f0 55%, #d2efff 100%)",
    },
]

export const bevelWallpapers: DesktopWallpaperDefinition[] = [
    {
        id: "plum-weave",
        label: "Plum weave",
        description: "Deep plum with a two-color dither.",
        background: pixelPattern(["#...", "..#.", ".#..", "...#"], "#3b1c37", "#4a2545"),
    },
    {
        id: "plum",
        label: "Plum",
        description: "Solid deep plum.",
        background: "#4a2545",
    },
    {
        id: "harbor",
        label: "Harbor",
        description: "Solid night blue.",
        background: "#1f2a44",
    },
    {
        id: "olive",
        label: "Olive",
        description: "Olive with a sparse dither.",
        background: pixelPattern(["#...", "....", "..#.", "...."], "#3f3d22", "#4b4a2a"),
    },
]

function facets(colors: { base: string; light: string; dark: string }) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
        <rect width="240" height="240" fill="${colors.base}"/>
        <path d="M0 0H120L0 120Z" fill="${colors.light}"/>
        <path d="M240 120V240H120Z" fill="${colors.light}"/>
        <path d="M120 0H240V120Z" fill="${colors.dark}"/>
        <path d="M0 240V120L120 240Z" fill="${colors.dark}"/>
    </svg>`
    return `${svgDataUrl(svg)} 0 0 / 240px 240px repeat, ${colors.base}`
}

export const flatWallpapers: DesktopWallpaperDefinition[] = [
    {
        id: "cobalt",
        label: "Cobalt",
        description: "Solid cobalt blue.",
        background: { light: "#1f5fbf", dark: "#0f2f5f" },
    },
    {
        id: "facets",
        label: "Facets",
        description: "Cobalt triangles.",
        background: {
            light: facets({ base: "#1f5fbf", light: "#2a6fd1", dark: "#1a52a6" }),
            dark: facets({ base: "#0f2f5f", light: "#14386f", dark: "#0b264e" }),
        },
    },
    {
        id: "tangerine",
        label: "Tangerine",
        description: "Solid orange.",
        background: { light: "#e0602d", dark: "#6e2a10" },
    },
    {
        id: "emerald",
        label: "Emerald",
        description: "Solid green.",
        background: { light: "#11966a", dark: "#0a4a35" },
    },
]

export const terminalWallpapers: DesktopWallpaperDefinition[] = [
    {
        id: "phosphor",
        label: "Phosphor",
        description: "A faint glow at the center of the tube.",
        background: "radial-gradient(ellipse at center, #08200f 0%, #030a05 55%, #010301 100%)",
    },
    {
        id: "crosshair",
        label: "Crosshair",
        description: "A dim grid of plus signs.",
        background: pixelPattern(
            [
                "............",
                "............",
                "............",
                "............",
                ".....#......",
                "....###.....",
                ".....#......",
                "............",
                "............",
                "............",
                "............",
                "............",
            ],
            "#0d3a1b",
            "#020604"
        ),
    },
    {
        id: "black",
        label: "Black",
        description: "Nothing but the tube.",
        background: "#000000",
    },
]
