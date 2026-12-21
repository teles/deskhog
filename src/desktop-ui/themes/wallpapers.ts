import type { DesktopWallpaperDefinition } from "../types"
import { svgDataUrl } from "../wallpapers"

/** A repeating one-bit pattern: `rows` are strings of "#" (black) and "." (white) pixels. */
function bitmapPattern(rows: string[]) {
    const pixels = rows.flatMap((row, y) =>
        [...row].flatMap((cell, x) => (cell === "#" ? [`<rect x="${x}" y="${y}" width="1" height="1"/>`] : []))
    )
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${rows[0].length}" height="${rows.length}" shape-rendering="crispEdges">
        <rect width="100%" height="100%" fill="#ffffff"/>
        <g fill="#000000">${pixels.join("")}</g>
    </svg>`
    return `${svgDataUrl(svg)} 0 0 / ${rows[0].length}px ${rows.length}px repeat, #ffffff`
}

export const bitmapWallpapers: DesktopWallpaperDefinition[] = [
    {
        id: "dots",
        label: "Dots",
        description: "Sparse dither.",
        background: bitmapPattern(["#...", "....", "..#.", "...."]),
    },
    {
        id: "gray",
        label: "Gray",
        description: "Fifty percent dither.",
        background: bitmapPattern(["#.", ".#"]),
    },
    {
        id: "weave",
        label: "Weave",
        description: "Woven diagonal pattern.",
        background: bitmapPattern(["#...#...", ".#.#.#.#", "..#...#.", ".#.#.#.#"]),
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
