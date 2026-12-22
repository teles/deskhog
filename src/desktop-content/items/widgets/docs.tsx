import { DesktopIconView, defineDesktopWidget, getFileIcon, useDesktop, type DesktopFile } from "../../../desktop-ui"

const shownFiles = 3

function findDocsFolder(files: DesktopFile[]) {
    return files.find((file) => file.kind === "folder" && file.name.toLowerCase() === "docs")
}

function DocsWidget() {
    const { files, openFile } = useDesktop()
    const docs = findDocsFolder(files)?.children?.slice(0, shownFiles) ?? []

    if (docs.length === 0) return <p className="m-0 text-desk-muted">No docs yet.</p>

    return (
        <ul className="m-0 grid list-none gap-0.5 p-0">
            {docs.map((file) => (
                <li key={file.id}>
                    <button
                        className="w-full grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-desk border-0 bg-transparent px-1.5 py-1 text-left text-desk-text cursor-pointer hover:bg-desk-accent-soft"
                        onClick={() => openFile(file.id)}
                        type="button"
                    >
                        <DesktopIconView icon={file.icon ?? getFileIcon(file)} size={16} variant="inline" />
                        <span className="truncate">{file.name}</span>
                        <span className="text-[11.5px] text-desk-muted">{file.kind}</span>
                    </button>
                </li>
            ))}
        </ul>
    )
}

export const desktopWidget = defineDesktopWidget({
    id: "docs",
    title: "Docs",
    size: "medium",
    component: DocsWidget,
    action: {
        label: "Browse",
        onSelect: (desktop) => {
            const folder = findDocsFolder(desktop.files)
            if (folder) desktop.openFile(folder.id)
        },
    },
    showOnMobile: false,
    order: 40,
})
