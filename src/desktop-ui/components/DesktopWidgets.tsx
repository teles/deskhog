import { useDesktop } from "../DesktopContext"
import { DesktopWidgetFrame } from "./DesktopWidgetFrame"

/**
 * The desktop's widget column: a two-cell-wide grid on the right of the workspace, under the windows. Renders
 * nothing when there are no widgets. `DesktopShell` includes it.
 */
export function DesktopWidgets() {
    const { widgets } = useDesktop()
    if (widgets.length === 0) return null

    return (
        <aside aria-label="Widgets" className="desktop-ui__widgets">
            {widgets.map((widget) => (
                <DesktopWidgetFrame key={widget.id} widget={widget} />
            ))}
        </aside>
    )
}
