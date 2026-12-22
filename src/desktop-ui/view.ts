import { useCallback, useEffect, useState } from "react"
import type { DesktopView, ResolvedDesktopSettings } from "./types"

export const viewStorageKey = (storageKey: string) => `${storageKey}:view`

function isViewPersisted(settings: ResolvedDesktopSettings) {
    if (typeof localStorage === "undefined") return false
    if (typeof settings.persistence === "boolean") return settings.persistence
    return settings.persistence.view ?? false
}

function readStoredView(settings: ResolvedDesktopSettings): DesktopView {
    if (!isViewPersisted(settings)) return "desktop"
    try {
        return localStorage.getItem(viewStorageKey(settings.storageKey)) === "website" ? "website" : "desktop"
    } catch {
        return "desktop"
    }
}

/** True when the settings configure a website view with at least one section. */
export function hasWebsiteView(settings: Pick<ResolvedDesktopSettings, "website">) {
    return Boolean(settings.website?.sections.length)
}

/**
 * The desktop or website view, saved with the other preferences. Without `settings.website` the view stays
 * on the desktop.
 */
export function useDesktopView(settings: ResolvedDesktopSettings) {
    const [chosenView, setChosenView] = useState<DesktopView>(() => readStoredView(settings))
    const view: DesktopView = hasWebsiteView(settings) ? chosenView : "desktop"

    const setView = useCallback((next: DesktopView) => setChosenView(next), [])

    useEffect(() => {
        if (!isViewPersisted(settings)) return
        try {
            localStorage.setItem(viewStorageKey(settings.storageKey), chosenView)
        } catch {
            // The view preference is a convenience; storage failures should never block rendering.
        }
    }, [chosenView, settings])

    return { view, setView }
}
