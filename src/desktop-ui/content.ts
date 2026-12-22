import type { DesktopApp, DesktopFileInput, DesktopFileKind, DesktopIcon, DesktopWidget } from "./types"

/** @deprecated Use `DesktopIcon`. */
export type DesktopIconInput = DesktopIcon

export interface DesktopAppDefinition<TData = unknown> extends Omit<DesktopApp<TData>, "icon"> {
    icon?: DesktopIconInput
    order?: number
}

export interface DesktopFileDefinition extends Omit<DesktopFileInput, "children" | "icon"> {
    icon?: DesktopIconInput
    children?: DesktopFileDefinition[]
    folder?: string | string[]
    order?: number
}

export interface DesktopWidgetDefinition extends DesktopWidget {
    order?: number
}

export interface DesktopContentRegistry {
    apps: DesktopAppDefinition[]
    files: DesktopFileDefinition[]
}

export function defineDesktopApp<TData>(app: DesktopAppDefinition<TData>): DesktopAppDefinition<TData> {
    return app
}

export function defineDesktopFile(file: DesktopFileDefinition): DesktopFileDefinition {
    return file
}

export function defineDesktopWidget(widget: DesktopWidgetDefinition): DesktopWidgetDefinition {
    return widget
}

export interface ParsedFrontmatter {
    attributes: Record<string, unknown>
    body: string
}

const frontmatterFence = "---"

function basename(path: string): string {
    const parts = path.split("/").filter(Boolean)
    return parts[parts.length - 1] || path
}

function dirname(path: string): string[] {
    const parts = path.split("/").filter(Boolean)
    parts.pop()
    return parts
}

function titleize(value: string): string {
    return value
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
}

function slug(value: string): string {
    return value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
}

function parseScalar(value: string): unknown {
    const trimmed = value.trim()
    if (trimmed === "true") return true
    if (trimmed === "false") return false
    if (trimmed === "null") return null
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed)
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
        const inner = trimmed.slice(1, -1).trim()
        if (!inner) return []
        return inner.split(",").map((item) => parseScalar(item))
    }

    return trimmed.replace(/^["']|["']$/g, "")
}

export function parseFrontmatter(source: string): ParsedFrontmatter {
    const normalized = source.replace(/\r\n/g, "\n")
    if (!normalized.startsWith(`${frontmatterFence}\n`)) {
        return { attributes: {}, body: normalized }
    }

    const closingIndex = normalized.indexOf(`\n${frontmatterFence}\n`, frontmatterFence.length + 1)
    if (closingIndex < 0) return { attributes: {}, body: normalized }

    const frontmatter = normalized.slice(frontmatterFence.length + 1, closingIndex)
    const body = normalized.slice(closingIndex + frontmatterFence.length + 2)
    const attributes: Record<string, unknown> = {}

    for (const line of frontmatter.split("\n")) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith("#")) continue

        const separatorIndex = trimmed.indexOf(":")
        if (separatorIndex < 0) continue

        const key = trimmed.slice(0, separatorIndex).trim()
        const value = trimmed.slice(separatorIndex + 1)
        attributes[key] = parseScalar(value)
    }

    return { attributes, body: body.replace(/^\n/, "") }
}

function stringAttribute(attributes: Record<string, unknown>, key: string): string | undefined {
    const value = attributes[key]
    return typeof value === "string" ? value : undefined
}

function booleanAttribute(attributes: Record<string, unknown>, key: string): boolean | undefined {
    const value = attributes[key]
    return typeof value === "boolean" ? value : undefined
}

function numberAttribute(attributes: Record<string, unknown>, key: string): number | undefined {
    const value = attributes[key]
    return typeof value === "number" ? value : undefined
}

function folderAttribute(attributes: Record<string, unknown>, sourcePath: string): string[] | undefined {
    const explicit = attributes.folder
    if (Array.isArray(explicit)) return explicit.filter((item): item is string => typeof item === "string")
    if (typeof explicit === "string") return explicit.split("/").filter(Boolean)

    const implicit = dirname(sourcePath).filter((part) => part !== "items")
    return implicit.length > 0 ? implicit.map(titleize) : undefined
}

export function markdownToDesktopFile(source: string, sourcePath: string): DesktopFileDefinition {
    const { attributes, body } = parseFrontmatter(source)
    const name = stringAttribute(attributes, "name") || stringAttribute(attributes, "title") || basename(sourcePath)
    const kind = (stringAttribute(attributes, "kind") as DesktopFileKind | undefined) || "markdown"

    return {
        id: stringAttribute(attributes, "id") || slug([...dirname(sourcePath), name].join("-")),
        name,
        kind,
        icon: stringAttribute(attributes, "icon"),
        folder: folderAttribute(attributes, sourcePath),
        order: numberAttribute(attributes, "order"),
        showOnDesktop: booleanAttribute(attributes, "showOnDesktop"),
        content: body,
        metadata: Object.fromEntries(
            Object.entries(attributes)
                .filter(
                    ([key, value]) =>
                        !["id", "name", "title", "kind", "icon", "folder", "order", "showOnDesktop"].includes(key) &&
                        value != null
                )
                .map(([key, value]) => [key, String(value)])
        ),
    }
}

function getOrCreateFolder(root: DesktopFileDefinition[], path: string[]): DesktopFileDefinition {
    let current = root
    let folder: DesktopFileDefinition | undefined

    for (let index = 0; index < path.length; index += 1) {
        const segment = path[index]
        folder = current.find((file) => file.kind === "folder" && file.name === segment)
        if (!folder) {
            folder = {
                id: slug(path.slice(0, index + 1).join("-")),
                name: segment,
                kind: "folder",
                children: [],
            }
            current.push(folder)
        }
        folder.children ||= []
        current = folder.children
    }

    return folder || { id: "root", name: "Root", kind: "folder", children: root }
}

function sortEntries<T extends { name: string; order?: number }>(entries: T[]): T[] {
    return [...entries].sort((left, right) => {
        const order = (left.order ?? 1000) - (right.order ?? 1000)
        return order === 0 ? left.name.localeCompare(right.name, undefined, { sensitivity: "base" }) : order
    })
}

function stripRegistryMetadata(file: DesktopFileDefinition): DesktopFileDefinition {
    const { folder: _folder, order: _order, children, ...rest } = file
    return {
        ...rest,
        children: children ? sortEntries(children).map(stripRegistryMetadata) : undefined,
    }
}

export function buildDesktopFileTree(files: DesktopFileDefinition[]): DesktopFileDefinition[] {
    const root: DesktopFileDefinition[] = []

    for (const file of sortEntries(files)) {
        const folderPath = typeof file.folder === "string" ? file.folder.split("/").filter(Boolean) : file.folder
        if (!folderPath?.length) {
            root.push(file)
            continue
        }

        const folder = getOrCreateFolder(root, folderPath)
        folder.children ||= []
        folder.children.push(file)
    }

    return sortEntries(root).map(stripRegistryMetadata)
}
