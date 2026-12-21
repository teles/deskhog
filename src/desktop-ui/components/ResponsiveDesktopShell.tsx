import { DesktopShell } from "./DesktopShell"
import { MobileShell } from "./MobileShell"
import { useMediaQuery } from "../useMediaQuery"

export interface ResponsiveDesktopShellProps {
    mobileQuery?: string
}

const defaultMobileQuery = "(max-width: 720px), (pointer: coarse)"

export function ResponsiveDesktopShell({ mobileQuery = defaultMobileQuery }: ResponsiveDesktopShellProps) {
    const isMobile = useMediaQuery(mobileQuery)

    return isMobile ? <MobileShell /> : <DesktopShell />
}
