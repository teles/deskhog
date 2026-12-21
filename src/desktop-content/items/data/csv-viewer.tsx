import {
    defineDesktopFile,
    type DesktopFileComponentProps,
    type DesktopFileViewerDefinition,
} from "../../../desktop-ui"

function CsvViewer({ file }: DesktopFileComponentProps) {
    const rows = (file.content || "")
        .trim()
        .split("\n")
        .map((row) => row.split(",").map((cell) => cell.trim()))
    const [header, ...body] = rows

    return (
        <div className="min-h-full p-4 overflow-auto">
            <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                    <tr>
                        {header?.map((cell) => (
                            <th className="border border-desk-border bg-desk-bg-soft p-2" key={cell}>
                                {cell}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {body.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                            {row.map((cell, cellIndex) => (
                                <td className="border border-desk-border p-2" key={`${rowIndex}-${cellIndex}`}>
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export const desktopFile = defineDesktopFile({
    id: "sample-csv",
    name: "sample.csv",
    kind: "text",
    mimeType: "text/csv",
    icon: "csv",
    folder: "Data",
    content: `Metric,Value
Open windows,4
Dock items,5
Content entries,12`,
})

export const fileViewers: DesktopFileViewerDefinition[] = [
    {
        id: "csv-viewer",
        extension: "csv",
        mimeType: "text/csv",
        component: CsvViewer,
    },
]
