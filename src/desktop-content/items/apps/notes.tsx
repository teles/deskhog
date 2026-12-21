import { defineDesktopApp, type DesktopAppProps } from "../../../desktop-ui"

function NotesApp({ data }: DesktopAppProps<{ seed?: string }>) {
    return (
        <div className="min-h-full p-6 leading-[1.55] select-text">
            <h1 className="mt-0">Notes</h1>
            <p>
                A tiny custom app. Data passed into windows appears here:
                <code> {data?.seed || "no custom payload"}</code>
            </p>
            <textarea
                aria-label="Scratch notes"
                className="w-full min-h-[220px] resize-y border border-desk-border rounded-lg bg-desk-bg-soft text-desk-text p-3"
                defaultValue={
                    "Use this space as a scratchpad.\n\nTry dragging the window, snapping it, and opening files."
                }
            />
        </div>
    )
}

export const desktopApp = defineDesktopApp({
    id: "notes",
    name: "Notes",
    icon: "edit",
    component: NotesApp,
    defaultSize: { width: 620, height: 500 },
    showOnDesktop: true,
    order: 20,
})
