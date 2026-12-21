import { defineConfig } from "vitest/config"

export default defineConfig({
    test: {
        environment: "jsdom",
        include: ["src/**/__tests__/**/*.test.{ts,tsx}"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html", "lcov"],
            include: ["src/desktop-ui/**/*.{ts,tsx}"],
            exclude: [
                "src/desktop-ui/**/*.d.ts",
                "src/desktop-ui/**/__tests__/**",
                "src/desktop-ui/components/**",
                "src/desktop-ui/apps/**",
                "src/desktop-ui/index.ts",
                "src/desktop-ui/types.ts",
                "src/desktop-ui/menuTypes.ts",
                "src/desktop-ui/DesktopProvider.tsx",
                "src/desktop-ui/DesktopContext.tsx",
                "src/desktop-ui/useFullscreen.ts",
                "src/desktop-ui/useMediaQuery.ts",
            ],
        },
    },
})
