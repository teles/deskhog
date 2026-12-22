# Web Desktop UI

This repository is a clean React/Vite project for a desktop-like experience
inside a website. It is intentionally brand-neutral and free of CMS, marketing,
auth, analytics, or serverless concerns.

## What is included

- A reusable React library in `src/desktop-ui`
- A content registry in `src/desktop-content`
- A demo app in `src/App.tsx`
- Multiple draggable, resizable, minimizable windows
- Snap left/right, maximize/restore, active window panel, keyboard shortcuts
- Draggable desktop icons with persisted positions
- Dock for pinned apps and open windows
- Built-in file explorer and file viewer apps
- Support for text, markdown, image, PDF, audio, video, URL/iframe, folders, and custom component files
- Selectable themes, each an era of desktop design: Retro (default, light and dark), 1-bit (1984), Bevel (1995), Aero (2007), and Flat (2013, light and dark), plus a hidden green-phosphor Terminal theme
- Theme and wallpaper pickers, and shareable theme links such as `?theme=1995`
- A contrast test that checks every theme and color scheme against WCAG AA
- Widgets: pinned panels in a column on the desktop and at the top of the mobile launcher (clock, focus timer, featured projects, and docs in the demo)
- "View as website": the same content as a regular scrolling page in the active theme, for visitors who prefer one
- Icons as glyph names drawn in each theme's treatment, with per-item colors
- Wallpapers registered as data and remembered per theme
- Responsive desktop/mobile shell presentations over the same provider state, including a paged mobile launcher and pinned app dock

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm build:lib
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm audit
pnpm audit:prod
```

The dev server runs at `http://localhost:5173`.

## Library usage

```tsx
import { DesktopProvider, ResponsiveDesktopShell } from "./desktop-ui"

export function App() {
    return (
        <DesktopProvider apps={apps} files={files} settings={{ title: "My desktop" }}>
            <ResponsiveDesktopShell />
        </DesktopProvider>
    )
}
```

See `src/desktop-content/registry.tsx` and `src/desktop-content/items` for a complete registry example,
and `src/desktop-content/settings.tsx` for the site configuration. The library docs live in
`src/desktop-ui/README.md`; the theme system is specified in `docs/theme-contract.md`.

## Project structure

```text
src/
  desktop-ui/          Reusable library
    apps/              Built-in apps: file explorer and file viewer
    components/        Shell, taskbar, dock, desktop icons, window frame, icon view
    themes/            Built-in theme definitions, stylesheets, and wallpapers
  desktop-content/     Demo data: Markdown/TSX desktop entries, content registry, site settings
  App.tsx              Demo composition: wires the content into the provider
```

## Keyboard shortcuts

- `Shift + W`: close focused window
- `Shift + ArrowLeft`: snap focused window left
- `Shift + ArrowRight`: snap focused window right
- `Shift + ArrowUp`: maximize focused window
- `Shift + ArrowDown`: minimize focused window
- `Shift + <`: open active windows panel
- `Shift + >`: focus next window
- `Escape`: close the active windows panel

## Release workflow

- CI runs on `main`, `master`, and all pull requests via `.github/workflows/ci.yml`.
- Package publish is automated via `.github/workflows/publish.yml` on tags like `v0.1.0` or manual dispatch.
- Demo deploy to GitHub Pages runs via `.github/workflows/deploy-pages.yml`.
- Dependabot is enabled for weekly dependency updates (`.github/dependabot.yml`).

Before the first publish, set `NPM_TOKEN` in repository secrets and push the repository to a remote.
