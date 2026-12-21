import { defineDesktopFile, type DesktopFileComponentProps } from "../../desktop-ui"

function ComponentFile({ file }: DesktopFileComponentProps) {
    return (
        <div className="min-h-full p-6 leading-[1.55] select-text">
            <h1 className="mt-0">{file.name}</h1>
            <p>
                This is a file whose content is a React component. It uses the built-in viewer app, but delegates
                rendering to the file module itself.
            </p>
            <button className="desktop-ui__button" type="button" onClick={() => alert("Custom file component action")}>
                Run custom action
            </button>
        </div>
    )
}

export const desktopFile = defineDesktopFile({
    id: "component-file",
    name: "component.app",
    kind: "component",
    icon: "idea",
    component: ComponentFile,
    order: 50,
})
