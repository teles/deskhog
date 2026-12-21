import { resolve } from "node:path"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// Library build for `src/desktop-ui`. Produces an ESM bundle in `dist/desktop-ui`.
// Type declarations are not emitted by this config — run `tsc -p tsconfig.lib.json`
// alongside if you need .d.ts output.
export default defineConfig({
    plugins: [react()],
    build: {
        outDir: "dist/desktop-ui",
        emptyOutDir: false,
        sourcemap: true,
        lib: {
            entry: resolve(__dirname, "src/desktop-ui/index.ts"),
            formats: ["es"],
            fileName: () => "index.js",
        },
        rollupOptions: {
            external: ["react", "react-dom", "react/jsx-runtime", /^react-icons\//],
        },
    },
})
