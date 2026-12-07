import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/** Scene pieces, side-panel parts and helpers that lessons share. */
const LESSON_KIT =
    /src\/(components\/iso\/|components\/(side-panel|cell-row|stat-row)\.|lib\/(count-label|word-hash|iso)\.|lessons\/(frame-finder|graph-tools|heap-tree)\.)/;

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    // React changes far less often than the app, so browsers keep it cached
                    if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
                    // pieces shared by many lessons: one chunk instead of a dozen tiny ones
                    if (LESSON_KIT.test(id)) return "lesson-kit";
                    return undefined;
                },
            },
        },
    },
});
