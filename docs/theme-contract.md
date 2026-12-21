# Theme contract

Status: phase 1 (groundwork) implemented; phases 2 to 4 are proposals.

This document defines what a desktop theme may change, what it may not, and how icons, wallpapers, and
theme selection work. It is the reference for implementing selectable themes, where each theme evokes an
era of desktop computing.

## Goals

- Visitors can switch the whole desktop between themes (for example 1984, 1995, 2007, 2013) at runtime.
- Content stays config-driven: adding an app, file, or project never requires per-theme work.
- Adding a theme never requires changes to components, apps, or content.
- The library stays brand-neutral. Themes are generic era styles, not replicas of real operating systems.

## Core rule

A theme changes appearance, never structure or behavior.

| A theme may change                          | A theme may not change                                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Colors, typography, borders, radii, shadows | Layout of the shell (menu bar on top, icons from the top-left, widget zone on the right, dock at the bottom) |
| Window chrome look (title bar, controls)    | Which items exist, their order, or their labels                                                              |
| Icon treatment (how a glyph is rendered)    | Window behavior (drag, resize, snap, keyboard shortcuts)                                                     |
| Wallpapers                                  | Content of apps and files                                                                                    |
| Motion intensity                            | Accessibility guarantees (focus visibility, contrast, reduced motion)                                        |

The only structural choices a theme can make are the enumerated `layout` options below.

## Concepts and naming

The library already uses `theme: "light" | "dark"`. That concept becomes **color scheme**, and **theme**
means the full visual style.

| Today                                        | After                                                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `settings.initialTheme: "light" \| "dark"`   | `settings.initialColorScheme`                                                                                |
| `useDesktop().theme / setTheme` (light/dark) | `useDesktop().colorScheme / setColorScheme`                                                                  |
| `data-desktop-theme="dark"` on `<html>`      | `data-desktop-color-scheme="dark"`                                                                           |
| (none)                                       | `settings.themes`, `settings.initialTheme`, `useDesktop().theme / setTheme(id)`, `data-desktop-theme="<id>"` |

The old light/dark names stay as deprecated aliases for one minor version. Phase 1 shipped the color
scheme half of this table; the theme names change meaning in phase 2.

## Theme definition

```ts
type DesktopColorScheme = "light" | "dark"

interface DesktopThemeDefinition {
    id: string // "default", "1984", "1995", "aero", "flat", "terminal"
    label: string // shown in the theme picker
    era?: string // "1984"; themes with an era appear on the timeline picker
    hidden?: boolean // easter eggs: selectable through the API only, never listed
    colorSchemes: Partial<Record<DesktopColorScheme, DesktopThemeTokens>> // at least one; the first key is the default
    wallpapers: DesktopWallpaperDefinition[] // at least one; the first is the default
    icons: DesktopIconTreatment
    layout?: Partial<DesktopThemeLayout>
    stylesheet?: string // optional theme CSS, scoped to [data-desktop-theme="<id>"]
}

interface DesktopThemeLayout {
    titleAlign: "left" | "center" // default "center"
    dock: "floating" | "full-width" // default "floating"; "full-width" reads as a taskbar
    motion: "none" | "subtle" | "full" // default "subtle"; "prefers-reduced-motion" always wins
}

function defineDesktopTheme(theme: DesktopThemeDefinition): DesktopThemeDefinition
```

`DesktopThemeTokens` is a complete object: TypeScript rejects a theme that misses a token, so no theme
can fall back to another theme's values by accident. The provider writes the active tokens as CSS custom
properties on `<html>` and sets `data-desktop-theme` and `data-desktop-color-scheme`.

The color scheme toggle is shown only when the active theme defines both schemes. Switching to a theme
that lacks the current scheme uses the theme's default scheme.

## Tokens

Token names keep the existing `--desktop-*` prefix. Existing tokens keep their names; new ones are added.
Every color in `styles.css` must come from a token, and component CSS may not contain raw color values.

### Color

| Token                                                      | Use                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| `--desktop-bg`                                             | Page background behind the shell                       |
| `--desktop-bg-strong`, `--desktop-bg-soft`                 | Translucent layers over the wallpaper (menu bar, dock) |
| `--desktop-panel`, `--desktop-panel-strong`                | Window and widget surfaces                             |
| `--desktop-border`, `--desktop-border-strong`              | Hairlines and frames                                   |
| `--desktop-text`, `--desktop-muted`                        | Primary and secondary text                             |
| `--desktop-accent`, `--desktop-accent-soft`                | Primary actions, highlights                            |
| `--desktop-accent-text` (new)                              | Text drawn on `--desktop-accent`                       |
| `--desktop-danger`                                         | Destructive actions, close hover                       |
| `--desktop-selection-bg`, `--desktop-selection-text` (new) | Selected icons, menu rows, list rows                   |
| `--desktop-focus-ring` (new)                               | Keyboard focus outline                                 |

### Typography

| Token                                   | Use                                                    |
| --------------------------------------- | ------------------------------------------------------ |
| `--desktop-font`, `--desktop-font-size` | UI text (existing)                                     |
| `--desktop-font-mono` (new)             | Terminal, code, metadata                               |
| `--desktop-font-display` (new)          | Window titles and headings; may equal `--desktop-font` |
| `--desktop-title-weight` (new)          | Title bar and heading weight                           |

### Shape and depth

| Token                                                                                | Use                                                                |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `--desktop-border-width` (new)                                                       | Frame width: 1px for most themes, 2px for the default retro theme  |
| `--desktop-radius`                                                                   | Existing generic radius                                            |
| `--desktop-radius-window`, `--desktop-radius-control`, `--desktop-radius-icon` (new) | Per-element radii                                                  |
| `--desktop-shadow`                                                                   | Active window shadow (existing)                                    |
| `--desktop-shadow-inactive`, `--desktop-shadow-menu` (new)                           | Inactive windows, menus and popovers                               |
| `--desktop-control-shadow`, `--desktop-control-shadow-pressed` (new)                 | Raised and pressed controls; bevels are expressed as inset shadows |
| `--desktop-field-shadow` (new)                                                       | Sunken inputs and trays                                            |

### Surface effects

| Token                             | Use                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------ |
| `--desktop-surface-blur` (new)    | `backdrop-filter` value for glass themes, `none` otherwise                     |
| `--desktop-surface-pattern` (new) | `background-image` for dither or pinstripe patterns, `none` otherwise          |
| `--desktop-gloss` (new)           | Highlight overlay gradient for glossy title bars and buttons, `none` otherwise |

### Window chrome

| Token                                                                      | Use                                                  |
| -------------------------------------------------------------------------- | ---------------------------------------------------- |
| `--desktop-titlebar-bg`, `--desktop-titlebar-text` (new)                   | Active window title bar                              |
| `--desktop-titlebar-bg-inactive`, `--desktop-titlebar-text-inactive` (new) | Inactive window title bar                            |
| `--desktop-titlebar-height` (new)                                          | Title bar height                                     |
| `--desktop-titlebar-pattern` (new)                                         | Stripes or dither in the title bar, `none` otherwise |

### Icons, dock, motion

| Token                                                                                       | Use                                                                             |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `--desktop-icon-size` (new)                                                                 | Desktop icon glyph box                                                          |
| `--desktop-icon-label-bg`, `--desktop-icon-label-text`, `--desktop-icon-label-shadow` (new) | Icon labels on the wallpaper; selection uses the selection tokens               |
| `--desktop-dock-bg`, `--desktop-dock-border`, `--desktop-dock-shadow`                       | Dock surface (phase 1)                                                          |
| `--desktop-dock-radius` (new)                                                               | Dock corner radius                                                              |
| `--desktop-motion-duration`, `--desktop-motion-easing` (new)                                | Window and menu transitions; `layout.motion: "none"` sets the duration to `0ms` |

### Component tokens added in phase 1

Phase 1 moved every raw color left in component rules into tokens, without changing how anything looks.
Themes may override these as well:

| Token                                                                | Use                                              |
| -------------------------------------------------------------------- | ------------------------------------------------ |
| `--desktop-accent-text`, `--desktop-danger-text`                     | Text on solid accent and danger fills (badges)   |
| `--desktop-shadow-menu`                                              | Menus and popovers                               |
| `--desktop-overlay`                                                  | Backdrop behind sheets                           |
| `--desktop-document-bg`                                              | Behind web pages and documents in the viewer     |
| `--desktop-brand-mark-bg`, `--desktop-brand-mark-shadow`             | The square mark in the menu bar                  |
| `--desktop-mobile-icon-bg`, `-border`, `-shadow`, `-shadow-active`   | Mobile launcher icon tiles                       |
| `--desktop-mobile-badge-shadow`, `-spotlight-shadow`, `-dock-shadow` | Mobile badges, search field, dock                |
| `--desktop-mobile-dot-shadow`, `-indicator-shadow`, `-sheet-shadow`  | Mobile page dots, home indicator, sheets         |
| `--desktop-illustration-warm`, `-leaf`, `-wood`                      | Offline viewer illustration                      |
| `--desktop-wallpaper-image-<id>`                                     | Image URLs used by the built-in photo wallpapers |

## Stylable slots

Theme CSS (`stylesheet`) may only target these stable class names and data attributes. Anything else is
internal and may change without notice. Widget slots arrive with the widget feature; every other slot
exists since phase 1.

| Slot               | Selector                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Shell root         | `.desktop-ui`                                                                                                                    |
| Menu bar (top)     | `.desktop-ui__taskbar`, `.desktop-ui__menubar`, `.desktop-ui__menu-items`, `.desktop-ui__menu-item`                              |
| Window             | `.desktop-ui__window`, `.is-maximized`, `.is-focused`                                                                            |
| Title bar          | `.desktop-ui__window-titlebar`, `.desktop-ui__window-title`                                                                      |
| Window controls    | `.desktop-ui__window-controls`, `[data-control="snap-left" \| "snap-right" \| "minimize" \| "maximize" \| "restore" \| "close"]` |
| Desktop icon       | `.desktop-ui__desktop-icon`, `.desktop-ui__desktop-icon-glyph`, `.desktop-ui__desktop-icon-label`, `.is-selected`                |
| Dock               | `.desktop-ui__dock`, `.desktop-ui__dock-item`, `.is-open`, `.is-active`                                                          |
| Widget             | `.desktop-ui__widget`, `.desktop-ui__widget-titlebar` (new)                                                                      |
| Buttons and fields | `.desktop-ui__button`, `.desktop-ui__icon-button`, `.desktop-ui__field`                                                          |
| Mobile             | `.desktop-ui__mobile-launcher`, `.desktop-ui__mobile-dock`, `.desktop-ui__mobile-window`                                         |
| Wallpaper          | `.desktop-ui--wallpaper-<id>` on the shell root                                                                                  |

Window controls render a default SVG glyph that theme CSS may hide and replace, for example with
`::before { content: "[x]" }` in the terminal theme. Controls keep their accessible names in every theme.

Widgets reuse the window chrome tokens: a widget is a small window without a close control.

## Icons

Icons must scale as items × themes, not items × themes drawings. Each item declares what its icon
means; each theme decides how icons look.

### Item side (content config)

```ts
type DesktopIconInput =
    | ReactNode // escape hatch: rendered as is in every theme
    | string // glyph token, for example "timer"
    | {
          glyph: string // glyph token
          color?: string // brand color of the item; themes may remap it
          overrides?: Record<string, ReactNode | string> // theme id → node or image URL
      }
```

Glyph tokens come from one open-source icon set (Lucide, through the existing `react-icons` dependency).
Pixel themes map the same tokens to a pixel icon set. Missing tokens fall back to a generic app glyph.

`overrides` is for flagship items only (for example a hand-made glossy Pairmodoro icon in the Aero
theme). Everything else uses the treatment.

### Theme side: treatments

The library implements a closed set of treatments in CSS. A theme picks one and sets its parameters.

| Treatment      | Look                                                                       | Color handling                                             | Used by                     |
| -------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------- |
| `outline-tile` | Glyph with an ink outline over a flat accent shape                         | Item color as the fill                                     | default                     |
| `pixel`        | Pixel-art glyph, crisp edges, optional inverted selection                  | `mono`: ignore color; `palette`: snap to the theme palette | 1984 (mono), 1995 (palette) |
| `glossy`       | Glyph on a gradient body with a top highlight, reflection, and soft shadow | Item color as the gradient base                            | Aero                        |
| `flat-tile`    | White glyph on a solid square or circle                                    | Item color as the tile                                     | Flat                        |
| `phosphor`     | Monospace or glyph in the phosphor color with glow                         | Ignore color                                               | Terminal                    |

```ts
interface DesktopIconTreatment {
    kind: "outline-tile" | "pixel" | "glossy" | "flat-tile" | "phosphor"
    palette?: string[] // for "pixel" with palette: item colors snap to the nearest entry
    mono?: boolean // for "pixel": 1-bit rendering
}
```

## Wallpapers

Since phase 1, wallpapers are data and `DesktopWallpaper` is an open string id. The provider takes a
`wallpapers` list (the built-in `desktopWallpapers` by default); in phase 2 each theme brings its own.

```ts
interface DesktopWallpaperDefinition {
    id: string
    label: string
    description?: string
    background: string | Record<DesktopColorScheme, string> // CSS background shorthand; may use tokens
}
```

The shell writes the active background to `--desktop-wallpaper` on its root element. A background that
differs per scheme lists both; one that reads tokens (`var(--desktop-bg)`) follows the scheme by itself.

From phase 2 the chosen wallpaper is stored per theme, so switching from 1984 to Aero and back restores
each theme's last wallpaper. Persistence keys: `${storageKey}:theme`, `${storageKey}:color-scheme`,
`${storageKey}:wallpaper:${themeId}`. Phase 1 uses `${storageKey}:color-scheme` and
`${storageKey}:wallpaper`, and migrates a light/dark value found under `${storageKey}:theme`.

## Choosing a theme

- `DesktopSettings.themes` registers the available themes; `DesktopSettings.initialTheme` picks the first-visit default.
- First visit always uses the default theme. Eras are opt-in.
- The built-in Settings app gets an Appearance section: a timeline of themes that have an `era`, the color scheme toggle when available, and the active theme's wallpapers.
- A `DesktopThemePicker` component lets content place the timeline elsewhere (menu bar, widget).
- Hidden themes are reachable only through `setTheme(id)`, for example a `theme crt` command in the Terminal app.
- Optional `?theme=<id>` URL parameter for sharing a specific theme, enabled by `settings.allowThemeFromUrl`.
- The "View as website" shell and the mobile shell use the active theme's tokens.

## Accessibility requirements

Every theme, in every color scheme it supports, must pass:

- Contrast of at least 4.5:1 for `text`, `muted`, `titlebar-text`, `selection-text`, `accent-text`, and `icon-label-text` against their backgrounds.
- A visible focus ring on every interactive slot.
- No pattern (`surface-pattern`, `titlebar-pattern`) behind body text.
- `prefers-reduced-motion` disables animations regardless of `layout.motion`.

## Validation

- **Types:** `DesktopThemeTokens` is complete per color scheme; missing tokens fail `pnpm typecheck`.
- **Contrast test:** a unit test computes the contrast pairs above for every registered theme and color scheme.
- **No raw colors:** `__tests__/styles.test.ts` fails if a component rule in `styles.css` contains a color literal, a named Tailwind color, or a selector for one color scheme. Only the token blocks may. (Phase 1.)
- **Screenshots:** a script renders every theme on desktop (1440×900) and mobile (390×844) for visual review, using headless Chrome as in the redesign screenshots.

## Planned themes

| Theme                            | Era          | Schemes     | Treatment         | Layout                                      | Notes                                                                        |
| -------------------------------- | ------------ | ----------- | ----------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| Default ("Teles OS" in the demo) | none         | light, dark | `outline-tile`    | center titles, floating dock                | Modern retro: cream paper, ink outlines, hard offset shadows                 |
| 1984                             | 1984         | light       | `pixel` (mono)    | center titles, full-width dock, motion none | 1-bit, dithered wallpaper, striped title bars                                |
| 1995                             | 1995         | light       | `pixel` (palette) | left titles, full-width dock                | Bevels via inset shadows; plum desktop, brick-red title bars, mustard accent |
| Aero                             | 2007         | light       | `glossy`          | left titles, floating dock                  | Glass surfaces with blur, sky and water wallpaper                            |
| Flat                             | 2013         | light, dark | `flat-tile`       | left titles, full-width dock                | Solid color blocks; widgets read as tiles                                    |
| Terminal                         | none, hidden | dark        | `phosphor`        | left titles, full-width dock, motion none   | Easter egg, unlocked from the Terminal app                                   |

Design references are the Stitch projects named "Teles OS – Retro", "Teles OS – 1984 1-bit",
"Teles OS – 1995 Bevel", "Teles OS – Frutiger Aero", "Teles OS – 2013 Flat", and "Teles OS – Terminal".

## Implementation phases

1. **Groundwork, no visual change.** Done. Light/dark renamed to color scheme with deprecated aliases and storage migration. Raw colors in `styles.css` moved into tokens, and the dark scheme now differs only in the token block. Wallpapers became a data registry, which also fixed Grid, Solid, and Midnight rendering as Aurora in the dark scheme. Added `is-focused`, `data-control`, and `desktop-ui__field`. The mobile dock became `settings.mobileDock` instead of app ids hardcoded in the library, and the demo's settings moved to `src/desktop-content/settings.tsx`. The object form of `DesktopIconInput` moved to phase 2: without treatments its `color` would have no effect.
2. **Theme engine and the first three themes.** `defineDesktopTheme`, token injection, per-theme wallpapers and persistence, the object form of `DesktopIconInput` with icon treatments, the Appearance section in Settings. Ship default, 1984, and Aero: the three most different styles, so the contract is tested at its extremes.
3. **1995 and Flat.** Mostly tokens and wallpapers.
4. **Terminal and sharing.** Hidden theme, Terminal command, `DesktopThemePicker`, URL parameter.

## Decisions

- **Naming:** the light/dark API is now `colorScheme`; `theme` will name the visual style.
- **Where themes live:** inside the library as opt-in imports (`web-desktop-ui/themes/1984`), since they are generic era styles without branding.
- **Library default:** the modern retro theme becomes the library default in phase 2.

## Open decisions

- **Pixel icon set:** which open-source pixel icon set backs the `pixel` treatment.
