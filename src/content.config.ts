// What a game and a blog post can say about themselves. The README shows how to add one.
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const games = defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/games" }),
    schema: ({ image }) =>
        z.object({
            title: z.string(),
            summary: z.string(),
            /** Which shelf on the Games page: "improve" (get better at something) or "fun". */
            shelf: z.enum(["improve", "fun"]),
            /** Lower comes first. */
            order: z.number(),
            /** The big spot on the home page. If several games ask for it, the lowest order wins. */
            featured: z.boolean().default(false),
            /** As shown, like "2026" or "2023–2024". */
            made: z.string(),
            kind: z.string(),
            /** 16:9, about 1600 x 900. */
            cover: image(),
            links: z.array(z.object({ label: z.string(), url: z.url(), download: z.boolean().default(false) })).min(1),
            /** Progress is saved to BB ID. */
            bbId: z.boolean().default(false),

            // Everything below is optional, and so is the text under the dashes. A game with takeaways or text gets a
            // place on the Work page, with a "How I made it" fold-out. A game without is only something to play.
            takeaways: z
                .array(z.object({ title: z.string(), text: z.string(), home: z.boolean().default(false) }))
                .default([]),
            learned: z.array(z.string()).default([]),
            used: z.array(z.string()).default([]),
        }),
});

const blog = defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
    schema: z.object({
        title: z.string(),
        summary: z.string(),
        date: z.coerce.date(),
        /** A draft only shows up while you run `npm run dev`. */
        draft: z.boolean().default(false),
    }),
});

export const collections = { games, blog };
