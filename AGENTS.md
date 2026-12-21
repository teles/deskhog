# AGENTS.md

This repository is now a clean React/Vite fork focused on a reusable desktop UI library.

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm format
```

Use `pnpm`, never `npm`.

## Structure

```text
src/
  desktop-ui/          Reusable desktop UI library
    apps/              Built-in apps
    components/        Shell, windows, taskbar, desktop icons
  desktop-content/     Demo content registry (markdown and TSX apps/files)
```

## Guidelines

- Keep the library independent from any brand or product-specific content.
- Prefer small typed APIs over app-specific assumptions.
- Keep file viewer behavior extensible through `DesktopFile.kind` and custom component files.
- Avoid adding routing, analytics, auth, or CMS dependencies to the library core.
- When adding a new reusable component under `src/desktop-ui/components`, add or update documentation in `README.md`.
