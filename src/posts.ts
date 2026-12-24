import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"blog">;

const newestFirst = (a: Post, b: Post) => b.data.date.getTime() - a.data.date.getTime();

export const publishedPosts = async (): Promise<Post[]> =>
    (await getCollection("blog", (post) => !post.data.draft)).sort(newestFirst);

/** Drafts are only for `npm run dev`. The live site is built without them. */
export const drafts = async (): Promise<Post[]> =>
    import.meta.env.DEV ? (await getCollection("blog", (post) => post.data.draft)).sort(newestFirst) : [];

export const showDate = (date: Date): string =>
    date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
