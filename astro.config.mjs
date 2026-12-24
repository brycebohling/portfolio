import { defineConfig } from "astro/config";

export default defineConfig({
    site: "https://brycebohling.com",
    trailingSlash: "always",
    // Keeps the space between two links that stand on their own lines. Astro 7 drops it otherwise.
    compressHTML: true,
    // BB ID knows the homepage at this port when both run on this computer (LOCAL_SITES in bb-id/.dev.vars).
    server: { port: 5191 },
    devToolbar: { enabled: false },
});
