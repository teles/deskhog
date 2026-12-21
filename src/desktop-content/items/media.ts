import { defineDesktopFile } from "../../desktop-ui"

export const desktopFile = defineDesktopFile({
    id: "media",
    name: "Media",
    kind: "folder",
    icon: "camera",
    order: 70,
    children: [
        {
            id: "demo-image",
            name: "aurora.svg",
            kind: "image",
            url:
                "data:image/svg+xml;utf8," +
                encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760">
                        <defs>
                            <linearGradient id="a" x1="0" y1="0" x2="1" y2="1">
                                <stop stop-color="#2563eb"/>
                                <stop offset=".52" stop-color="#14b8a6"/>
                                <stop offset="1" stop-color="#f8fafc"/>
                            </linearGradient>
                        </defs>
                        <rect width="1200" height="760" fill="url(#a)"/>
                        <circle cx="260" cy="180" r="190" fill="white" opacity=".22"/>
                        <circle cx="860" cy="250" r="260" fill="#0f172a" opacity=".18"/>
                        <path d="M0 600 C260 460 420 700 690 540 S980 420 1200 510 V760 H0Z" fill="white" opacity=".28"/>
                    </svg>
                `),
        },
        {
            id: "example-pdf",
            name: "sample.pdf",
            kind: "pdf",
            url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
        },
    ],
})
