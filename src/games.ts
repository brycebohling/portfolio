// Every page asks here for the games, so they all agree on the order and on what counts as a story.
import { getCollection, type CollectionEntry } from "astro:content";

export type Game = CollectionEntry<"games">;

export const allGames = async (): Promise<Game[]> =>
    (await getCollection("games")).sort((a, b) => a.data.order - b.data.order);

/** A game with takeaways or text has something to tell, and gets a place on the Work page. */
export const hasStory = (game: Game): boolean => game.data.takeaways.length > 0 || Boolean(game.body?.trim());

/** The story of a game is the fold-out on the Work page. */
export const storyUrl = (game: Game): string => `/work/#${game.id}`;

/** "2026 · Web game" */
export const about = ({ data: { made, kind } }: Game): string => `${made} · ${kind}`;

export const SHELVES = [
    { id: "improve", title: "Get better at something", text: "Games that leave you with a skill you can use." },
    { id: "fun", title: "Just for fun", text: "No homework here." },
] as const;
