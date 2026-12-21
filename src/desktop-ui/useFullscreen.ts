import { useCallback, useEffect, useState } from "react"

export function useFullscreen() {
    const [isFullscreen, setIsFullscreen] = useState(false)
    const [isFullscreenSupported, setIsFullscreenSupported] = useState(false)

    useEffect(() => {
        if (typeof document === "undefined") return

        const updateFullscreenState = () => {
            setIsFullscreen(Boolean(document.fullscreenElement))
        }

        setIsFullscreenSupported(Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen))
        updateFullscreenState()

        document.addEventListener("fullscreenchange", updateFullscreenState)
        return () => document.removeEventListener("fullscreenchange", updateFullscreenState)
    }, [])

    const toggleFullscreen = useCallback(() => {
        if (typeof document === "undefined") return

        if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => undefined)
            return
        }

        if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) return
        void document.documentElement.requestFullscreen().catch(() => undefined)
    }, [])

    return { isFullscreen, isFullscreenSupported, toggleFullscreen }
}
