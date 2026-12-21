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
import { FcTodoList } from "react-icons/fc"

const apps = [
    {
        id: "notes",
        name: "Notes",
        icon: <FcTodoList size={18} />,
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

### Color scheme

The shell supports a light and a dark color scheme. Set the first-visit scheme
with `settings.initialColorScheme`, and read or change it with
`useDesktop().colorScheme` and `setColorScheme`. The provider mirrors it on
`<html data-desktop-color-scheme="light|dark">`.

`settings.initialTheme`, `useDesktop().theme`, and `setTheme` still work as
deprecated aliases. In the next minor version they will refer to selectable
themes (see `docs/theme-contract.md`).

### Wallpapers

Wallpapers are data: an id, a label, an optional description, and a CSS
`background` value, either one string or one per color scheme. Backgrounds may
use the `--desktop-*` tokens, so they follow the color scheme automatically.

The built-in list is exported as `desktopWallpapers`. Pass `wallpapers` to the
provider to replace it, or spread the built-ins to extend it. Set the
first-visit wallpaper with `settings.wallpaper`; an unknown id falls back to the
first registered wallpaper.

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

`useDesktop()` exposes `wallpaper`, `wallpapers`, and `setWallpaper` for custom
settings UIs. Use `resolveWallpaperBackground(wallpaper, colorScheme)` to render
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

### Persistence

Set `settings.persistence` to persist shell state under `settings.storageKey`.
By default, color scheme, wallpaper, and window layout persistence are enabled:

```tsx
<DesktopProvider
    settings={{
        storageKey: "my-desktop",
        persistence: { colorScheme: true, wallpaper: true, windows: true },
    }}
/>
```

Keys are `${storageKey}:color-scheme`, `${storageKey}:wallpaper`, and
`${storageKey}:windows`. A color scheme saved by earlier versions under
`${storageKey}:theme` is migrated on load.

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
- `Dock` for pinned apps and currently open app windows
- top menu bar with stateful nested menus
- desktop, file, and window context menu targets

`MobileShell` renders the same provider state as:

- fullscreen app windows
- a mobile launcher with alphabetized desktop apps/files
- swipeable launcher pages when the icon grid exceeds one screen
- a pinned bottom dock for common apps/files
- a bottom-sheet active windows switcher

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
color, shadow, and surface comes from a `--desktop-*` token defined at the top
of the file: once for the light scheme in `:root`, and again for the values that
differ in `:root[data-desktop-color-scheme="dark"]`. Component rules contain no
raw colors and no scheme-specific selectors, and `__tests__/styles.test.ts`
enforces both.

Override tokens to restyle the shell:

```css
:root {
    --desktop-accent: #2563eb;
    --desktop-radius: 8px;
}

:root[data-desktop-color-scheme="dark"] {
    --desktop-accent: #60a5fa;
}
```

Stable hooks for custom CSS:

| Element          | Selector                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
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
as a side-effect-free file at `web-desktop-ui/styles.css`. `react`,
`react-dom`, and `react-icons/fc` are externalized.

## Tests

```bash
pnpm test
```

Covers the reducer (open, focus, close, minimize, maximize, restore, snap,
cycle, rebound).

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
