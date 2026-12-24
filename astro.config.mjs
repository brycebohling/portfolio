import { defineConfig } from "astro/config";

export default defineConfig({
    site: "https://brycebohling.com",
    trailingSlash: "always",
    // BB ID knows the homepage at this port when both run on this computer (LOCAL_SITES in bb-id/.dev.vars).
    server: { port: 5191 },
    devToolbar: { enabled: false },
});
