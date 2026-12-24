// The pixel-art design, kept from before. It has its own look and shares the games and the posts in ../src/content.
import { defineConfig } from "astro/config";

export default defineConfig({
    site: "https://brycebohling.com",
    trailingSlash: "always",
    // Keeps the space between two links that stand on their own lines. Astro 7 drops it otherwise.
    compressHTML: true,
    server: { port: 5192 },
    devToolbar: { enabled: false },
    vite: { server: { fs: { allow: [".."] } } },
});
