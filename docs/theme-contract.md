# Theme contract

Status: implemented. Phases 1 (groundwork), 2 (theme engine, Retro, 1-bit, Aero), 3 (Bevel, Flat), and 4
(hidden Terminal theme, theme pickers, theme links) are done; the remaining items are under "Open decisions"
and the planned checks in "Validation".

This document defines what a desktop theme may change, what it may not, and how icons, wallpapers, and
theme selection work. Each theme evokes an era of desktop computing.

## Goals

- Visitors can switch the whole desktop between themes (for example 1984, 1995, 2007, 2013) at runtime.
- Content stays config-driven: adding an app, file, or project never requires per-theme work.
- Adding a theme never requires changes to components, apps, or content.
- The library stays brand-neutral. Themes are generic era styles, not replicas of real operating systems.
- Style, logic, and data stay apart: a theme's look lives in CSS, its metadata in TypeScript, and content
  never references a theme.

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

**Color scheme** is light or dark. **Theme** is the full visual style, and a theme lists the color schemes
it supports.

| Before phase 1                               | Now                                                                  |
| -------------------------------------------- | -------------------------------------------------------------------- |
| `settings.initialTheme: "light" \| "dark"`   | `settings.initialColorScheme`; `settings.initialTheme` is a theme id |
| `useDesktop().theme / setTheme` (light/dark) | `colorScheme / setColorScheme`; `theme / setTheme` use theme ids     |
| `data-desktop-theme="dark"` on `<html>`      | `data-desktop-color-scheme="dark"`, and `data-desktop-theme="<id>"`  |
| `persistence.theme` (light/dark)             | `persistence.colorScheme`; `persistence.theme` persists the theme id |
| `${storageKey}:theme` held light/dark        | holds the theme id; a light/dark value found there is migrated       |

For compatibility, `initialTheme: "light" | "dark"` and `setTheme("light" | "dark")` still set the color
scheme when no registered theme has that id.

## Theme definition

A theme has two halves: a definition in TypeScript (data the shell needs to offer and apply it) and a
stylesheet (everything it looks like).

```ts
interface DesktopThemeDefinition {
    id: string // "retro", "bitmap", "bevel", "aero", "flat"; used in data-desktop-theme and storage
    label: string // shown in pickers and menus
    description?: string
    era?: string // "1984"; shown on the timeline, used to sort it
    hidden?: boolean // easter eggs: selected with setTheme(id) or a link, listed only while active
    colorSchemes: DesktopColorScheme[] // at least one; the first is used when the preferred one is unsupported
    wallpapers?: DesktopWallpaperDefinition[] // defaults to the provider's `wallpapers`
    icons: DesktopIconTreatment // "outline-tile" | "pixel" | "glossy" | "flat-tile" | "phosphor"
    layout?: Partial<DesktopThemeLayout>
}

interface DesktopThemeLayout {
    titleAlign: "left" | "center" // default "left"
    dock: "floating" | "full-width" // default "floating"; "full-width" sits on the bottom edge like a taskbar
    motion: "none" | "subtle" | "full" // default "subtle"; prefers-reduced-motion always wins
}

function defineDesktopTheme(theme: DesktopThemeDefinition): DesktopThemeDefinition
```

`DesktopProvider` takes `themes` (default `[retroTheme]`; the first is the default theme). The provider
sets these attributes on `<html>`, and the stylesheets key off them:

| Attribute                   | Value                      |
| --------------------------- | -------------------------- |
| `data-desktop-theme`        | Active theme id            |
| `data-desktop-color-scheme` | Active color scheme        |
| `data-desktop-icons`        | The theme's icon treatment |
| `data-desktop-title-align`  | `layout.titleAlign`        |
| `data-desktop-dock`         | `layout.dock`              |
| `data-desktop-motion`       | `layout.motion`            |

The color scheme is a preference. A theme that does not support it uses its first scheme, and the
preference returns with the next theme that supports it. Toggles and menus for the color scheme appear only
when the active theme supports more than one.

### Theme stylesheet

The base tokens in `styles.css` are the default (retro) theme. They are declared in `:where(:root)` and
`:where(:root[data-desktop-color-scheme="dark"])`, so any theme selector wins regardless of source order.

A theme stylesheet overrides tokens in `:root[data-desktop-theme="<id>"]` (and
`:root[data-desktop-theme="<id>"][data-desktop-color-scheme="dark"]` when it supports dark). It may also
restyle the slots listed below, with every selector starting with `:root[data-desktop-theme="<id>"]`.
Built-in theme stylesheets live in `src/desktop-ui/themes/<id>.css` and are imported by `styles.css`; they
are inert until selected. A custom theme ships its own stylesheet under the same rules. Scoped rules may sit
inside `@media` or `@supports`, and keyframes are named `desktop-ui-<id>-*` so they cannot collide.

Tokens were planned as a complete TypeScript object. They live in CSS instead: themes need gradients,
patterns, and `color-mix()` that read naturally in CSS, nothing is injected at runtime, and the style test
enforces the scoping rules.

## Tokens

Token names use the `--desktop-*` prefix. Component rules may not contain raw colors; only token blocks
may. Border colors are applied with longhands, so a border token may list one color per side
(`top right bottom left`); bevels use this with inset shadows for the inner edge. A theme may also define
private helper tokens in its own block, such as `--desktop-bevel-*`. Groups:

### Type and palette

| Token                                                      | Use                                       |
| ---------------------------------------------------------- | ----------------------------------------- |
| `--desktop-font`, `--desktop-font-size`                    | UI text                                   |
| `--desktop-font-mono`                                      | Clock, window count, terminal, code       |
| `--desktop-font-display`                                   | Window titles                             |
| `--desktop-bg`, `--desktop-bg-strong`, `--desktop-bg-soft` | Page background and soft layers           |
| `--desktop-panel`, `--desktop-panel-strong`                | Menus, windows, cards                     |
| `--desktop-line`                                           | Ink: outlines, the default strong border  |
| `--desktop-border`, `--desktop-border-strong`              | Hairlines and frames                      |
| `--desktop-text`, `--desktop-muted`                        | Primary and secondary text                |
| `--desktop-accent`, `--desktop-accent-soft`, `-text`       | Highlights; text on accent fills          |
| `--desktop-danger`, `--desktop-danger-text`                | Destructive actions                       |
| `--desktop-brand`, `--desktop-brand-text`                  | The brand button in the menu bar          |
| `--desktop-selection-bg`, `--desktop-selection-text`       | Menu rows, menu triggers, pressed buttons |
| `--desktop-focus-ring`                                     | Keyboard focus outline                    |

### Shape and depth

| Token                                                                        | Use                                             |
| ---------------------------------------------------------------------------- | ----------------------------------------------- |
| `--desktop-border-width`                                                     | Frame width: 2px retro, 1px elsewhere           |
| `--desktop-radius`                                                           | Windows                                         |
| `--desktop-radius-control`, `--desktop-radius-menu`, `--desktop-radius-pill` | Buttons, menus, pill fields                     |
| `--desktop-shadow-color`                                                     | Base for hard shadows                           |
| `--desktop-shadow`, `--desktop-shadow-inactive`                              | Focused and unfocused windows                   |
| `--desktop-shadow-menu`, `--desktop-shadow-control`                          | Menus and popovers; buttons and the brand mark  |
| `--desktop-surface-blur`                                                     | `backdrop-filter` for glass themes, else `none` |
| `--desktop-overlay`, `--desktop-document-bg`                                 | Sheet backdrop; behind documents in the viewer  |

### Chrome

| Token                                                                                    | Use                                                 |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `--desktop-taskbar-bg`, `-border`, `-height`, `-shadow`                                  | Menu bar                                            |
| `--desktop-brand-border`, `-shadow`, `--desktop-brand-mark-bg`, `-shadow`, `-radius`     | Brand button and its mark                           |
| `--desktop-button-bg`, `-bg-hover`, `-border`, `-shadow`, `-primary-bg`, `-primary-text` | `.desktop-ui__button` and icon buttons              |
| `--desktop-button-border-pressed`, `-shadow-pressed`, `-pressed-offset`                  | Pressed buttons                                     |
| `--desktop-window-bg`, `-border`, `-body-bg`, `-padding`                                 | Window frame, content area, inner frame band        |
| `--desktop-menu-border`                                                                  | Menu and context menu frame                         |
| `--desktop-titlebar-bg`, `-text`, `-bg-inactive`, `-text-inactive`                       | Title bar per focus state; may be gradients         |
| `--desktop-titlebar-pattern`, `-pattern-inactive`                                        | Stripes or dither layered over the title bar        |
| `--desktop-titlebar-border`, `-height`                                                   | Title bar divider and height                        |
| `--desktop-title-size`, `-weight`, `-bg`, `-padding`                                     | Title text, and the box behind it (1984)            |
| `--desktop-control-size`, `-radius`, `-bg`, `-text`, `-border`, `-shadow`                | Window controls                                     |
| `--desktop-control-border-pressed`, `-shadow-pressed`                                    | Pressed window controls                             |
| `--desktop-control-close-bg`, `-close-text`                                              | The close control                                   |
| `--desktop-dock-bg`, `-border`, `-shadow`, `-radius`                                     | Dock                                                |
| `--desktop-widget-cell`, `-gap`, `-zone-bottom`                                          | Widget grid: cell size, gap, dock clearance         |
| `--desktop-widget-bg`, `-border`, `-radius`, `-padding`, `-shadow`                       | Widget frame; defaults to the window's              |
| `--desktop-widget-titlebar-bg`, `-text`, `-pattern`, `-border`, `-height`                | Widget title bar; defaults to the inactive window's |
| `--desktop-website-width`, `-hero-height`, `-bg`                                         | Website view: content width, top height, page color |
| `--desktop-website-section-bg`, `-border`, `-shadow`                                     | Website sections; default to the inactive window's  |

### Icons and mobile

| Token                                                                                  | Use                                                    |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `--desktop-icon-color`                                                                 | Fallback item color; each icon sets its own            |
| `--desktop-icon-app`, `-folder`, `-document`, `-media`, `-link`                        | Default colors for built-in apps and file kinds        |
| `--desktop-icon-ink`, `--desktop-icon-stroke`                                          | Glyph and outline color; glyph stroke width            |
| `--desktop-icon-tile-radius`, `--desktop-icon-tile-shadow`                             | Tile shape                                             |
| `--desktop-icon-pixel-tint`                                                            | Share of the item color in `pixel` tiles: 0% is 1-bit  |
| `--desktop-gloss-light`, `--desktop-gloss-dark`                                        | Highlight and shade mixed into glossy and flat tiles   |
| `--desktop-icon-label-bg`, `-text`, `-bg-selected`, `-text-selected`, `-radius`        | Desktop icon labels                                    |
| `--desktop-mobile-icon-*`, `--desktop-mobile-*-shadow`, `--desktop-mobile-dock-radius` | Mobile launcher, dock, search, sheets                  |
| `--desktop-mobile-label-shadow`                                                        | Mobile launcher labels, which use the icon label color |
| `--desktop-illustration-warm`, `-leaf`, `-wood`                                        | Offline viewer illustration                            |
| `--desktop-wallpaper-image-<id>`                                                       | Image URLs used by the built-in photo wallpapers       |

## Stylable slots

Theme stylesheets may target only these stable class names and data attributes. Anything else is internal
and may change without notice.

| Slot               | Selector                                                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shell root         | `.desktop-ui`, `.desktop-ui--mobile`, `.desktop-ui--wallpaper-<id>`                                                                                                         |
| Menu bar (top)     | `.desktop-ui__taskbar`, `.desktop-ui__brand`, `.desktop-ui__menu-trigger`, `.desktop-ui__menu-items`, `.desktop-ui__menu-item`                                              |
| Window             | `.desktop-ui__window`, `.is-maximized`, `.is-focused`, `.desktop-ui__window-body`                                                                                           |
| Title bar          | `.desktop-ui__window-titlebar`, `.desktop-ui__window-title`, `.desktop-ui__window-menu`                                                                                     |
| Window controls    | `.desktop-ui__window-controls`, `[data-control="snap-left" \| "snap-right" \| "minimize" \| "maximize" \| "restore" \| "close"]`                                            |
| Desktop icon       | `.desktop-ui__desktop-icon`, `.desktop-ui__desktop-icon-glyph`, `.desktop-ui__desktop-icon-label`, `.is-selected`                                                           |
| Icons              | `.desktop-ui__icon`, `.desktop-ui__icon--tile`, `.desktop-ui__icon--inline`, `[data-glyph]`                                                                                 |
| Dock               | `.desktop-ui__dock`, `.desktop-ui__dock-item`, `.is-open`, `.is-active`                                                                                                     |
| Buttons and fields | `.desktop-ui__button`, `.desktop-ui__icon-button`, `.desktop-ui__field`                                                                                                     |
| Pickers            | `.desktop-ui__option-grid`, `.desktop-ui__option`, `[aria-checked]`, `.desktop-ui__option-preview`, `-eyebrow`, `-label`, `-description`                                    |
| Mobile             | `.desktop-ui__mobile-launcher`, `.desktop-ui__mobile-dock`, `.desktop-ui__mobile-window`                                                                                    |
| Widgets            | `.desktop-ui__widgets`, `.desktop-ui__widget`, `--small`, `--medium`, `--large`, `.desktop-ui__widget-titlebar`, `-title`, `-action`, `-body`                               |
| Website view       | `.desktop-ui--website`, `.desktop-ui__website-header`, `-nav`, `-toggle`, `-hero`, `-hero-card`, `-main`, `-section`, `-section-title`, `-section-body`, `-link`, `-footer` |

Window controls render a glyph that theme CSS may hide; 1-bit shows it only on hover, and Terminal replaces
it with bracketed text such as `[x]`. Controls keep their accessible names in every theme, and no theme
removes a control.

## Icons

Icons scale as items plus themes, not items times themes: each item declares what its icon means, each
theme decides how icons look.

### Item side (content config)

```ts
type DesktopIcon =
    | string // glyph name, for example "timer"
    | { glyph: string; color?: string } // glyph plus the item's color
    | ReactElement // escape hatch: rendered as is in every theme
```

Apps, files, dock entries, windows, and menu items all take a `DesktopIcon`. Glyph names resolve through
the glyph registry: `desktopGlyphs` (Lucide, through `react-icons`) merged with the provider's `glyphs`
prop, which can add names or replace any glyph. Files without an icon get their kind's icon from
`getFileIcon`. `DesktopIconView` renders any `DesktopIcon`: `"tile"` draws the treatment around the glyph
(desktop, dock, launcher, explorer), `"inline"` draws the glyph alone in the text color (menus, title bars,
lists).

Per-theme overrides for flagship items (a hand-drawn icon for one theme) are deferred until a theme needs
one; a `glyphs` override already replaces a glyph everywhere.

### Theme side: treatments

The library implements a closed set of treatments in CSS, keyed on `data-desktop-icons`.

| Treatment      | Look                                                    | Color handling                        | Used by           |
| -------------- | ------------------------------------------------------- | ------------------------------------- | ----------------- |
| `outline-tile` | Ink glyph on a tile with an ink outline and hard shadow | Item color fills the tile             | Retro (default)   |
| `pixel`        | Ink glyph on a square tile, crisp edges, square caps    | Tinted by `--desktop-icon-pixel-tint` | 1-bit (0%), Bevel |
| `glossy`       | White glyph on a round gradient body with a highlight   | Item color is the base                | Aero              |
| `flat-tile`    | White glyph on a solid tile                             | Item color fills the tile             | Flat              |
| `phosphor`     | Glyph in the accent color with a glow                   | Ignored                               | Terminal          |

## Wallpapers

Wallpapers are data, and `DesktopWallpaper` is an open string id.

```ts
interface DesktopWallpaperDefinition {
    id: string
    label: string
    description?: string
    background: string | Record<DesktopColorScheme, string> // CSS background shorthand; may use tokens
}
```

The shell writes the active background to `--desktop-wallpaper` on its root element. A theme offers its own
`wallpapers`, or the provider's list when it has none. `svgDataUrl()` turns inline SVG into a `url()` for
illustrated or patterned wallpapers.

The chosen wallpaper is stored per theme, so switching from 1984 to Aero and back restores each theme's
last wallpaper. Until the visitor picks one, a theme shows `settings.wallpaper` if it offers that id, and
its first wallpaper otherwise.

Persistence keys: `${storageKey}:theme`, `${storageKey}:color-scheme`, and
`${storageKey}:wallpaper:${themeId}`. The phase 1 key `${storageKey}:wallpaper` is still read as a
fallback.

## Choosing a theme

- First visit uses `settings.initialTheme`, or the first registered theme. Eras are opt-in.
- `getAppearanceMenuItems(desktop)` builds the Theme, Appearance (light/dark), and Wallpaper submenus used by the menu bar and the desktop context menu. A submenu that would offer one choice is left out.
- `DesktopThemePicker` and `DesktopWallpaperPicker` render the themes and the active theme's wallpapers as preview cards in a keyboard-navigable radio group. The demo Settings app uses both, plus a light/dark toggle when the theme supports both.
- `listDesktopThemes(themes, activeId)` returns what pickers and menus show: every theme that is not hidden, plus the active one if it is. `matchDesktopTheme(themes, query)` finds a theme by id, label, or era, ignoring case.
- With `settings.allowThemeFromUrl`, a link such as `?theme=1995` opens the desktop in that theme. The parameter wins over the saved theme, is removed from the address bar once applied, and the theme is then saved like any other choice. Hidden themes match too, so a link can share an easter egg.
- The demo Terminal app accepts `theme <id|label|era>` and `mode light|dark`; `theme light|dark` still works. The unlisted `crt` command switches the hidden Terminal theme on, and `crt off` returns to the previous theme; `help` only hints that some commands are not listed.

## Accessibility requirements

Every theme, in every color scheme it supports, must pass:

- WCAG 2.2 AA contrast: at least 4.5:1 for text against its background, and 3:1 for icons that identify a control and for the focus ring. The library's text is 11–14px, so the large-text exception never applies. `__tests__/contrast.test.ts` checks this (see "Validation").
- A visible focus ring on every interactive slot.
- No pattern (`titlebar-pattern`, dithered wallpapers) behind body text.
- `prefers-reduced-motion` disables animations regardless of `layout.motion`.

## Validation

- **No raw colors:** `__tests__/styles.test.ts` fails if a component rule in `styles.css` contains a color literal, a named Tailwind color, or a color scheme selector; only the base token blocks may.
- **Theme scoping:** the same test checks that every built-in theme except the base one has a stylesheet imported by `styles.css`, that every selector in it starts with `:root[data-desktop-theme="<id>"]`, and that raw colors appear only in its token blocks.
- **Behavior:** provider tests cover theme selection, fallback, layout attributes, color scheme coercion, theme persistence, per-theme wallpapers, and themes from the URL; picker tests cover listing, selection, keyboard navigation, and hidden themes.
- **Screenshots:** a headless Chrome script renders every theme on desktop (1440×900) and mobile (390×844) for visual review.
- **Contrast:** `__tests__/contrast.test.ts` reads the token blocks of `styles.css` and each theme stylesheet, applies them in cascade order for every theme and color scheme, and measures about 45 text and background pairs: menu bar, menus, title bars, window text, buttons, selection, desktop icon labels, widgets, the mobile launcher, and the website view. A few component rules (the mobile search field and status bar) are read from `styles.css` as well.
    - Translucent surfaces are painted over the layers listed under them. When the wallpaper is under a surface, every color of every wallpaper of that theme counts, because a window or icon can sit over any part of it. Photos have no known colors, so their fallback color stands in for them.
    - A vertical gradient counts only across the middle of its box (30% to 70% of its height), where text sits, so a gloss highlight at the top does not count. Other gradients count with every stop.
    - A text shadow that outlines text (`--desktop-mobile-label-shadow`) counts as a halo: the text is measured against the shadow color.
    - Not covered: colors set in theme slot rules instead of tokens, icon tile colors (they come from content), and text inside apps.
    - Run `CONTRAST_REPORT=1 pnpm exec vitest run src/desktop-ui/__tests__/contrast.test.ts` to print every measurement. When a theme fails, the message names the pair, the ratio, and both colors.

## Themes

| Theme (id)            | Era          | Schemes     | Treatment      | Layout                                      | Status  | Notes                                                                                                                    |
| --------------------- | ------------ | ----------- | -------------- | ------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| Retro (`retro`)       | none         | light, dark | `outline-tile` | left titles, floating dock                  | Phase 2 | Library default. Cream paper, ink outlines, hard offset shadows                                                          |
| 1-bit (`bitmap`)      | 1984         | light       | `pixel`        | center titles, full-width dock, motion none | Phase 2 | 1-bit, dithered wallpapers, striped title bars                                                                           |
| Bevel (`bevel`)       | 1995         | light       | `pixel` (78%)  | left titles, full-width dock, motion none   | Phase 3 | Raised and sunken bevels; plum desktop, brick-red title bars, dark gold accent                                           |
| Aero (`aero`)         | 2007         | light       | `glossy`       | left titles, floating dock, motion full     | Phase 2 | Glass with blur, glossy pills, sky and meadow wallpaper                                                                  |
| Flat (`flat`)         | 2013         | light, dark | `flat-tile`    | left titles, full-width dock                | Phase 3 | Solid color blocks, square corners, no shadows; cobalt wallpapers                                                        |
| Terminal (`terminal`) | none, hidden | dark        | `phosphor`     | left titles, full-width dock, motion subtle | Phase 4 | Easter egg (`crt` in the Terminal app). Monospace, glow, scanlines, inverse video, titles in the border, blinking cursor |

Ids and labels are words and the era is the year, so the timeline reads "1984 · 1-bit", "1995 · Bevel",
and so on; the Terminal accepts either. Design references are the Stitch projects named "Teles OS – Retro", "Teles OS – 1984
1-bit", "Teles OS – 1995 Bevel", "Teles OS – Frutiger Aero", "Teles OS – 2013 Flat", and "Teles OS –
Terminal".

## Implementation phases

1. **Groundwork, no visual change.** Done. Light/dark renamed to color scheme, raw colors moved into tokens, wallpapers became data (fixing Grid, Solid, and Midnight in the dark scheme), `is-focused`, `data-control`, `desktop-ui__field`, and `settings.mobileDock`.
2. **Theme engine and the first three themes.** Done. `DesktopThemeDefinition` and the `themes` prop, theme stylesheets, layout attributes, per-theme wallpapers and persistence, the glyph registry with `DesktopIconView` and five treatments, shared appearance menus, and the Appearance section in the demo Settings app. Retro became the library default, with a new illustrated "Hills" wallpaper. Window, title bar, taskbar, and dock styles moved from Tailwind utilities in components to token-driven CSS.
3. **1995 and Flat.** Done. Two stylesheets and two wallpaper sets, plus base support they needed: per-side border colors, pressed states for buttons and window controls, a window frame band, a menu bar shadow, tinted `pixel` tiles, and mobile labels that follow the icon label tokens.
4. **Terminal and sharing.** Done. The hidden Terminal theme and its `crt` unlock, `DesktopThemePicker` and `DesktopWallpaperPicker`, `getThemeWallpapers`, `listDesktopThemes` (hidden themes listed while active), `matchDesktopTheme`, and `settings.allowThemeFromUrl`. Theme stylesheets may now use `@media`, `@supports`, and prefixed keyframes.
5. **Contrast test.** Done. The contrast test above, and the fixes it found: darker reds for Retro's brand and danger colors, dark text on the light danger fills of Retro and Flat dark, a darker accent, danger red, and inactive title bar in Bevel, a darker danger red, inactive title, and focus ring in Aero, a softer gloss on Aero's close button, darker Tangerine and Emerald wallpapers and a dark selected label in Flat, a more opaque mobile search field and status buttons, and a mobile status bar that uses the icon label colors over the wallpaper.

## Decisions

- **Naming:** the light/dark API is `colorScheme`; `theme` names the visual style.
- **Where themes live:** inside the library (`retroTheme`, `bitmapTheme`, `bevelTheme`, `aeroTheme`, `flatTheme`, `desktopThemes`); an app opts in by passing them to `themes`. Their stylesheets ship in `styles.css` and stay inert until selected.
- **Library default:** Retro.
- **Tokens in CSS, metadata in TypeScript:** see "Theme stylesheet".
- **Fonts:** themes name font stacks but the library loads no fonts. 1-bit asks for Chicago-style fonts and falls back to Geneva, Monaco, and monospace, and Bevel uses Tahoma or Verdana; an app can load a pixel font to complete the look.

## Open decisions

- **Pixel icon set:** the `pixel` treatment draws Lucide glyphs with crisp edges for now. An open-source pixel set can replace them through the `glyphs` prop, ideally only while a pixel theme is active.
