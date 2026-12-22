# desktop-ui

Reusable React components and state for a desktop-style website UI.

## Public API

```tsx
import { DesktopProvider, ResponsiveDesktopShell } from "./desktop-ui"
;<DesktopProvider apps={apps} files={files} contextMenus={contextMenus} settings={{ title: "My desktop" }}>
    <ResponsiveDesktopShell />
</DesktopProvider>
```

## Core concepts

### Apps

Apps are React components registered with the provider.

```tsx
const apps = [
    {
        id: "notes",
        name: "Notes",
        icon: { glyph: "notes", color: "#f2b630" },
        component: NotesApp,
        defaultSize: { width: 620, height: 500 },
        minSize: { width: 360, height: 260 },
        showOnDesktop: true,
    },
]
```

App components receive:

```tsx
function NotesApp({ windowId, data }: DesktopAppProps) {
    return <div />
}
```

Set `singleInstance: true` on apps that should reuse their existing window
instead of opening duplicates. Launching a single-instance app again focuses and
restores the existing window. Leave it unset for apps that should allow multiple
windows, such as terminals, file explorers, documents, or folders.

Use `useDesktop()` inside app components to open windows/files, update titles, snap/minimize windows, or read the file registry.

### Icons

Apps, files, dock entries, windows, and menu items take a `DesktopIcon`:

- a glyph name, such as `"folder"`, drawn in the active theme's icon treatment;
- a glyph with the item's color, such as `{ glyph: "timer", color: "#d9463b" }`;
- a React element, rendered as is in every theme.

Glyph names come from `desktopGlyphs` (Lucide icons through `react-icons`). Pass
`glyphs` to the provider to add names or replace built-in ones:

```tsx
import { LuRocket } from "react-icons/lu"

<DesktopProvider apps={apps} glyphs={{ rocket: LuRocket }}>
```

Files without an icon get the icon of their kind (`getFileIcon`). Render any
`DesktopIcon` in custom UI with `DesktopIconView`: `variant="tile"` draws the
theme's treatment around the glyph, `variant="inline"` draws the glyph alone in
the text color, and `fallback` covers empty icons and unknown glyph names.

### Files

Files power the built-in explorer and viewer apps.

```tsx
const files = [
    {
        id: "docs",
        name: "Docs",
        kind: "folder",
        children: [
            {
                id: "readme",
                name: "README.md",
                kind: "markdown",
                content: "# Hello",
            },
        ],
    },
]
```

`kind` and `id` can be omitted when using `DesktopFileInput`; the provider
normalizes ids from the folder path and infers kind from extension, MIME type,
or URL.

For dynamic files, pass `fileSource` instead of `files`:

```tsx
<DesktopProvider
    apps={apps}
    fileSource={{
        load: async () => fetch("/api/files").then((response) => response.json()),
    }}
>
    <DesktopShell />
</DesktopProvider>
```

Supported file kinds:

- `folder`
- `text`
- `markdown`
- `image`
- `pdf`
- `audio`
- `video`
- `url`
- `component`

`component` files can provide a React component and are rendered by `FileViewerApp`.
`url` files render in a full-window iframe. If the taskbar Wi-Fi toggle is off,
the URL viewer shows the built-in offline runner instead of loading the iframe.
Consumers can override any built-in viewer:

```tsx
const fileViewers = {
    markdown: MarkdownViewer,
}

;<DesktopProvider apps={apps} files={files} fileViewers={fileViewers}>
    <DesktopShell />
</DesktopProvider>
```

For more granular matching, pass `fileViewerRegistry` entries:

```tsx
const fileViewerRegistry = [
    {
        extension: "csv",
        mimeType: "text/csv",
        component: CsvViewer,
    },
]

;<DesktopProvider apps={apps} files={files} fileViewerRegistry={fileViewerRegistry}>
    <DesktopShell />
</DesktopProvider>
```

File helpers are exported for custom shells: `normalizeFileTree`,
`inferFileKind`, `listFiles`, `searchFiles`, `sortFiles`,
`getFileSelectionRange`, `toggleFileSelection`, `mergeFileSelection`, and
`uniqueSelection`.

### Content Registry

The library includes small helpers for projects that want a directory of desktop
items outside the reusable core. A Vite app can combine Markdown and TSX modules
with `import.meta.glob`:

```tsx
import { buildDesktopFileTree, markdownToDesktopFile } from "./desktop-ui"

const markdown = import.meta.glob<string>("./desktop-content/items/**/*.md", {
    eager: true,
    import: "default",
    query: "?raw",
})

const files = buildDesktopFileTree(
    Object.entries(markdown).map(([path, source]) => markdownToDesktopFile(source, path))
)
```

Markdown files support simple frontmatter:

```md
---
id: docs-readme
name: README.md
icon: file
folder: Docs
---

# Hello
```

TSX entries can use `defineDesktopApp` and `defineDesktopFile` to keep metadata
close to the component implementation.

### Menus

`DesktopMenu`, `DesktopMenuItem`, and related item types are exported from the
library. `MenuBar` uses the same data shape as the desktop context menu: action
items, separators, and arbitrarily nested submenus.

The built-in taskbar now behaves like an OS menu bar: click opens a root menu,
hovering switches between open root menus, `ArrowLeft`/`ArrowRight` moves across
root menus, `ArrowUp`/`ArrowDown` navigates items, `ArrowRight` enters a submenu,
and `Escape` closes. The right side also includes Wi-Fi and fullscreen toggles
next to the clock; turning Wi-Fi off makes built-in URL viewers render the
offline state.

### Context menus

Use `contextMenus` to extend desktop, folder, file, and window menus:

```tsx
const contextMenus = {
    desktop: (_target, desktop) => [
        {
            label: "Open Notes",
            onSelect: () => desktop.openApp("notes"),
        },
    ],
}
```

The factory receives the target and a desktop API with app/window/file actions.
Extension items are placed before the built-in actions.

File targets include `selectedFiles` when the menu is opened from a
multi-selection. Folder targets include the current folder, when available, plus
the visible children.

The built-in File Explorer persists its last folder, search query, and selection
under `settings.storageKey`.

### Widgets

Widgets are small pinned panels, like desk accessories: a title bar without
window controls, an optional action, and your content. Pass them to the
provider in display order:

```tsx
import { DesktopProvider, defineDesktopWidget } from "./desktop-ui"

const projects = defineDesktopWidget({
    id: "projects",
    title: "Projects",
    size: "large", // "small" (1×1, default) | "medium" (2×1) | "large" (2×2)
    component: ProjectList,
    action: { label: "About", onSelect: (desktop) => desktop.openApp("about") },
    showOnMobile: false,
})

;<DesktopProvider apps={apps} widgets={[clock, projects]} />
```

`DesktopShell` shows them in a column on the right of the workspace, two cells
wide and under the windows; it scrolls when it runs out of height. The mobile
launcher puts the widgets with `showOnMobile` (the default) at the top of its
first page, where a widget cell is two icon cells wide and two tall, so two
small widgets cover the first two rows. Widgets that do not fit on the first
page are left out on mobile.

Widgets look like inactive windows in every theme. The `--desktop-widget-*`
tokens (cell size, gap, background, border, title bar) default to the window
tokens, and a theme may override them or restyle the `desktop-ui__widget*`
slots. `DesktopWidgetFrame` renders one widget's chrome for custom layouts.

### Themes

A theme is a complete visual style: colors, type, window chrome, icon
treatment, wallpapers, and a few layout options. Themes never change content or
behavior. The library ships five, plus a hidden one:

| Theme             | Export          | Era  | Color schemes | Look                                          |
| ----------------- | --------------- | ---- | ------------- | --------------------------------------------- |
| Retro             | `retroTheme`    |      | light, dark   | Cream paper, ink outlines, hard shadows       |
| 1-bit             | `bitmapTheme`   | 1984 | light         | One-bit black and white, dithered and striped |
| Bevel             | `bevelTheme`    | 1995 | light         | Raised and sunken bevels in sixteen colors    |
| Aero              | `aeroTheme`     | 2007 | light         | Glass, gloss, and blue skies                  |
| Flat              | `flatTheme`     | 2013 | light, dark   | Solid color blocks, no shadows, type first    |
| Terminal (hidden) | `terminalTheme` |      | dark          | Green phosphor on black, with scanlines       |

Retro is the default. Register the themes visitors can choose from; the first
one is used on the first visit unless `settings.initialTheme` names another:

```tsx
import { DesktopProvider, ResponsiveDesktopShell, desktopThemes } from "./desktop-ui"

;<DesktopProvider apps={apps} themes={desktopThemes} settings={{ initialTheme: "retro" }}>
    <ResponsiveDesktopShell />
</DesktopProvider>
```

`useDesktop()` exposes `theme`, `themes`, `activeTheme`, `layout`, and
`setTheme(id)`. When more than one theme is registered, the menu bar and the
desktop context menu list them; `getAppearanceMenuItems(useDesktop())` builds
the same submenus for custom menus.

`DesktopThemePicker` renders the themes as preview cards in a radio group: each
card shows the theme's wallpaper, its era (or "Default" for the first-visit
theme), label, and description. `DesktopWallpaperPicker` does the same for the
active theme's wallpapers. Both use the `desktop-ui__option*` slots, so themes
restyle them, and support arrow keys, Home, and End.

```tsx
import { DesktopThemePicker, DesktopWallpaperPicker } from "./desktop-ui"

function AppearanceSettings() {
    return (
        <>
            <DesktopThemePicker />
            <DesktopWallpaperPicker showDescriptions={false} />
        </>
    )
}
```

For custom pickers, `listDesktopThemes(themes, theme)` returns the themes to
show, `matchDesktopTheme(themes, "1995")` finds one by id, label, or era, and
`useDesktop().getThemeWallpapers(id)` returns a theme's wallpapers.

Set `settings.allowThemeFromUrl` to let links choose the theme: `?theme=1995`,
`?theme=bevel`, or `?theme=Bevel` all open Bevel. The parameter wins over the
saved theme, is removed from the address bar once applied, and the theme is
then saved like any other choice. It is off by default.

A custom theme is a definition plus a stylesheet. The definition is data:

```tsx
const paperTheme = defineDesktopTheme({
    id: "paper",
    label: "Paper",
    era: "1990",
    colorSchemes: ["light"],
    icons: "flat-tile", // "outline-tile" | "pixel" | "glossy" | "flat-tile" | "phosphor"
    layout: { titleAlign: "center", dock: "full-width", motion: "subtle" },
    wallpapers: [{ id: "paper", label: "Paper", background: "#f4efe4" }],
})
```

The stylesheet overrides tokens, and may restyle the stable slots, under the
theme's selector (see [Styling](#styling)):

```css
:root[data-desktop-theme="paper"] {
    --desktop-accent: #8a3b12;
    --desktop-titlebar-bg: #e8dcc4;
    --desktop-border-width: 1px;
}
```

Set `hidden: true` for an easter egg: the theme is listed only while active,
and is reached with `setTheme(id)` or a `?theme=` link. Theme stylesheets may
use `@media` and `@supports`, and name keyframes `desktop-ui-<id>-*`. See `docs/theme-contract.md` for the full contract: the token
list, the stable slots, the icon treatments, and accessibility requirements.

### Color scheme

The color scheme is light or dark. Set the first-visit scheme with
`settings.initialColorScheme`, and read or change it with
`useDesktop().colorScheme` and `setColorScheme`. The provider mirrors it on
`<html data-desktop-color-scheme="light|dark">`.

Each theme lists the schemes it supports in `colorSchemes`. The scheme is a
preference: a theme that does not support it uses its first scheme, and the
preference comes back with the next theme that does. `useDesktop().colorSchemes`
lists the schemes of the active theme, and the menus offer the toggle only when
there is a choice.

For compatibility with earlier versions, `initialTheme: "light" | "dark"` and
`setTheme("light" | "dark")` set the color scheme when no theme has that id.

### Wallpapers

Wallpapers are data: an id, a label, an optional description, and a CSS
`background` value, either one string or one per color scheme. Backgrounds may
use the `--desktop-*` tokens, so they follow the color scheme automatically.

The built-in list is exported as `desktopWallpapers`; its first entry, Hills,
is an illustrated landscape that follows the color scheme. A theme may bring
its own list (`bitmapWallpapers`, `bevelWallpapers`, `aeroWallpapers`,
`flatWallpapers`, `terminalWallpapers`); themes without one use the
provider's `wallpapers`. Pass `wallpapers` to the provider to replace the
built-ins, or spread them to extend the list. Set the first-visit wallpaper with
`settings.wallpaper`; a theme that does not offer that id starts on its first
wallpaper. The chosen wallpaper is remembered per theme. `svgDataUrl(svg)`
turns inline SVG into a `url()` for illustrated or patterned backgrounds.

```tsx
import paperUrl from "./paper.jpg"

const wallpapers = [
    ...desktopWallpapers,
    defineDesktopWallpaper({
        id: "paper",
        label: "Paper",
        description: "Warm paper texture.",
        background: `url(${paperUrl}) center / cover no-repeat, var(--desktop-bg)`,
    }),
    defineDesktopWallpaper({
        id: "dusk",
        label: "Dusk",
        background: { light: "linear-gradient(#fde68a, #c7d2fe)", dark: "linear-gradient(#28160d, #111827)" },
    }),
]

<DesktopProvider wallpapers={wallpapers} settings={{ wallpaper: "paper" }}>
    <DesktopShell />
</DesktopProvider>
```

`useDesktop()` exposes `wallpaper`, `wallpapers` (those of the active theme),
and `setWallpaper` for custom settings UIs. Use `resolveWallpaperBackground(wallpaper, colorScheme)` to render
previews. A custom shell root with the `desktop-ui` class can paint the active
wallpaper with `style={useWallpaperStyle()}`.

The built-in image wallpapers are stored as 2560x1440 JPG assets:

- `misty-valley`
- `winter-river`
- `fjord-lake`
- `mono-mountain`

Image credits:

| Wallpaper       | Photo                                                                                                                                      | Author       | License                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------ | ------------------------------------------------ |
| `misty-valley`  | [Green valley with mountains](https://unsplash.com/photos/a-green-valley-with-mountains-in-the-background-KHi3v2KDvPk)                     | YearOne      | [Unsplash License](https://unsplash.com/license) |
| `winter-river`  | [River through a snow covered forest](https://unsplash.com/photos/a-river-running-through-a-snow-covered-forest-LZs0TpGPoXg)               | Juho Luomala | [Unsplash License](https://unsplash.com/license) |
| `fjord-lake`    | [Lake surrounded by snow covered mountains](https://unsplash.com/photos/a-lake-surrounded-by-trees-and-snow-covered-mountains-yZQEqTehwnU) | Daniel Stiel | [Unsplash License](https://unsplash.com/license) |
| `mono-mountain` | [Grayscale mountain range](https://unsplash.com/photos/grayscale-photo-of-mountain-range-huo3vkkp7z0)                                      | Walling      | [Unsplash License](https://unsplash.com/license) |

### Website view

Some visitors would rather read a regular page. Set `settings.website` and the
shells offer a "View as website" toggle in the menu bar, the Desktop menu, and
the mobile status bar:

```tsx
<DesktopProvider
    settings={{
        website: {
            tagline: "Side projects and experiments.",
            sections: ["app:about", { id: "file:readme", title: "Docs" }, "file:links"],
            footer: "© 2026 Example",
        },
    }}
/>
```

Sections use the dock's `app:<appId>` and `file:<fileId>` ids, in page order;
each one is also a link in the header. An app section renders the app's
component, a file renders as in the file viewer, a link file becomes a link,
and a folder lists its links and files. The page uses the active theme: the
header looks like the menu bar, the top shows the wallpaper, and the sections
look like windows. Opening a window from a section (an app button that calls
`openApp`, for example) switches back to the desktop to show it.

`view` and `setView` on `useDesktop()` read and change the view; the choice is
saved with the other preferences. Without `settings.website` the view stays on
the desktop. `DesktopShell` and `MobileShell` render `DesktopWebsite` while the
view is `"website"`; a custom shell can do the same. `--desktop-website-*`
tokens set the page width, the height of the top, and the section frames, and
`desktop-ui__website*` slots let a theme restyle the page.

### Persistence

Set `settings.persistence` to persist shell state under `settings.storageKey`.
By default, theme, color scheme, wallpaper, view, and window layout persistence
are enabled:

```tsx
<DesktopProvider
    settings={{
        storageKey: "my-desktop",
        persistence: { theme: true, colorScheme: true, wallpaper: true, view: true, windows: true },
    }}
/>
```

Keys are `${storageKey}:theme`, `${storageKey}:color-scheme`,
`${storageKey}:wallpaper:<themeId>`, `${storageKey}:view`, and
`${storageKey}:windows`. Values saved
by earlier versions are migrated: a light/dark value under `${storageKey}:theme`
becomes the color scheme, and `${storageKey}:wallpaper` is read when a theme has
no wallpaper of its own yet.

Window layout persistence stores serializable window data, geometry, status, and
z-order. Non-serializable data is ignored instead of breaking storage.

### Window behavior

The provider owns window state:

- open/focus/close
- minimize/restore
- maximize/restore previous size
- snap left/right
- cycle focus
- update title/data

Closing is animated: windows enter the `closing` status, play the CSS transition
for `windowCloseAnimationMs`, and are removed after the animation finishes.

Window movement and resize logic lives in `components/WindowFrame.tsx`.

### Shell

`ResponsiveDesktopShell` switches between the floating desktop UI and the mobile
UI with the default query `(max-width: 720px), (pointer: coarse)`. Pass
`mobileQuery` to customize the breakpoint.

```tsx
<ResponsiveDesktopShell mobileQuery="(max-width: 640px)" />
```

`DesktopShell` renders:

- `Taskbar`
- `DesktopSurface`
- open `WindowFrame` instances
- `ActiveWindowsPanel`
- `DesktopWidgets`, the widget column
- `Dock` for pinned apps and currently open app windows
- top menu bar with stateful nested menus
- `DesktopWebsite` in place of all of the above while the view is `"website"`
- desktop, file, and window context menu targets

`MobileShell` renders the same provider state as:

- fullscreen app windows
- a mobile launcher with widgets at the top and alphabetized desktop apps/files
- swipeable launcher pages when the icon grid exceeds one screen
- a pinned bottom dock for common apps/files
- a bottom-sheet active windows switcher
- `DesktopWebsite` while the view is `"website"`

Configure the mobile dock with `settings.mobileDock`. Entries are item ids in
the `app:<appId>` or `file:<fileId>` format, or objects that also override the
label or icon. Without it, the dock shows the first four taskbar apps.

```tsx
<DesktopProvider
    settings={{
        mobileDock: [{ id: "file:data", label: "Data", icon: <FcDataSheet size={32} /> }, "app:about", "app:settings"],
    }}
/>
```

Use `DesktopShell` or `MobileShell` directly when a consumer wants to force one
presentation.

## Styling

The library uses plain CSS in `styles.css`, scoped under `.desktop-ui`. Every
color, shadow, border, and surface comes from a `--desktop-*` token. The base
tokens at the top of the file are the Retro theme: once in `:where(:root)`, and
again for the values that differ in
`:where(:root[data-desktop-color-scheme="dark"])`. The other built-in themes
override them in `themes/<id>.css`, scoped to
`:root[data-desktop-theme="<id>"]`. Component rules contain no raw colors and no
scheme-specific selectors, and `__tests__/styles.test.ts` enforces this for the
base stylesheet and every theme stylesheet.

Base tokens use `:where()`, so overrides win without extra specificity:

```css
:root {
    --desktop-accent: #2563eb;
    --desktop-radius: 8px;
}

:root[data-desktop-color-scheme="dark"] {
    --desktop-accent: #60a5fa;
}
```

The provider also mirrors the active theme on `<html>` for CSS hooks:
`data-desktop-theme`, `data-desktop-color-scheme`, `data-desktop-icons` (the
icon treatment), `data-desktop-title-align`, `data-desktop-dock`, and
`data-desktop-motion`.

Stable hooks for custom CSS:

| Element          | Selector                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Icons            | `.desktop-ui__icon`, `.desktop-ui__icon--tile`, `.desktop-ui__icon--inline`, `[data-glyph="<name>"]`                          |
| Focused window   | `.desktop-ui__window.is-focused`                                                                                              |
| Window controls  | `.desktop-ui__window-controls [data-control="snap-left" \| "snap-right" \| "minimize" \| "maximize" \| "restore" \| "close"]` |
| Text fields      | `.desktop-ui__field`                                                                                                          |
| Active wallpaper | `.desktop-ui--wallpaper-<id>`                                                                                                 |

## Typed apps

Use `defineApp<TData>` to declare an app whose `data` payload is strongly typed:

```tsx
import { defineApp, type DesktopAppProps } from "./desktop-ui"

interface NotesData {
    seed?: string
}

const notesApp = defineApp<NotesData>({
    id: "notes",
    name: "Notes",
    component: ({ data }: DesktopAppProps<NotesData>) => <code>{data?.seed}</code>,
})
```

## Reducer

Window state is implemented as a pure reducer, exported for testing or to build
custom shells:

```tsx
import { windowReducer, type WindowAction } from "./desktop-ui"
```

Supported actions: `open`, `close`, `closeAll`, `focus`, `minimize`, `update`,
`setTitle`, `setData`, `maximize`, `snap`, `cycle`, and `rebound` (used to
re-clamp windows when the workspace resizes).

The reducer is pure: `open` takes the new window's `id` from the caller (use
`createWindowId(appId)`), and single-instance apps focus their existing window
instead. Through `DesktopProvider`, `openWindow`, `openApp`, and `openFile`
return the window that was opened or focused.

## Building as a library

```bash
pnpm build:lib
```

Outputs an ESM bundle and `.d.ts` files under `dist/desktop-ui`. CSS is shipped
as a side-effect-free file at `web-desktop-ui/styles.css`, which imports the
theme stylesheets. `react`, `react-dom`, and `react-icons` are externalized. The
library loads no fonts: themes name font stacks with system fallbacks.

## Tests

```bash
pnpm test
```

Covers the reducer (open, focus, close, minimize, maximize, restore, snap,
cycle, rebound), the provider, shells, menus, pickers, widgets, and the website
view. Two tests guard themes: `styles.test.ts` keeps raw colors in token blocks
and theme rules scoped to their theme, and `contrast.test.ts` checks WCAG AA
contrast for every theme and color scheme. See `docs/theme-contract.md`.

## Accessibility

- Desktop icons render in a grid (`role="grid"`); arrow keys move the selection
  and Enter/Space activates.
- The taskbar includes nested `Desktop`, `Apps`, `Files`, and `Window` menus.
- The dock exposes app buttons with `aria-pressed` for the focused app and badges
  for multiple open windows.
- Right-clicking empty desktop space opens a context menu for common desktop
  actions.
- The active windows panel takes initial focus on open and closes on `Escape`.
- File explorer cards support arrow-key navigation, range selection with Shift,
  additive selection with Ctrl/Cmd, Ctrl/Cmd+A, drag selection, and context
  menus inside the Explorer.
