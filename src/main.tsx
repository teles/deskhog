import React from "react"
import ReactDOM from "react-dom/client"
import "@fontsource-variable/ibm-plex-sans"
import App from "./App"
import "./desktop-ui/styles.css"

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>
)
