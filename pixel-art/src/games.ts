export * from "../../src/games";
import type { Game } from "../../src/games";

/** Here every game with a story has its own page. */
export const storyUrl = (game: Game): string => `/games/${game.id}/`;
