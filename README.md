# brycebohling.com

My games, my work and my blog. Built with [Astro](https://astro.build): every page is made ahead of time, so the live site is plain files.

You need [Node](https://nodejs.org) 22.23.4 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5191. Every push to `main` goes live.

## Add a game

1. Put a picture in `src/assets/covers`, 16:9, about 1600 x 900.
2. Copy a file in `src/content/games`, for example `hack-and-slash.md`. The file name becomes the address of its story: `/work/#hack-and-slash`.
3. Change what is in it.

That one file puts the game on the home page, the Games page and the Work page.

| Line | What it does |
| --- | --- |
| `shelf` | `improve` for "Get better at something", `fun` for "Just for fun" |
| `order` | Lower comes first |
| `featured: true` | The big spot on the home page. The home page shows that one and the next four |
| `bbId: true` | Says that signing in saves the progress |
| `links` | The buttons. For a file, add `download: true` |

**The story is optional.** `takeaways`, `learned`, `used` and the text under the dashes make the place on the Work page, with its "How I made it" fold-out. Leave them all out, and the game is only something to play. `home: true` on a takeaway shows it on the home page, up to three.

Game builds (zips) are too big for this repo. They go in the downloads.brycebohling.com bucket (ask Dad), and the game links to them.

## Write a blog post

Copy `src/content/blog/example-post.md`, give it a new name and write. With `draft: true` only you see it, at http://localhost:5191/blog/ while `npm run dev` runs. Delete that line and push, and it is out.

Until the first post is out, the blog says "Coming soon". After that it turns into the list of posts by itself.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/content` | The games and the posts. Most changes happen here |
| `src/pages` | One file for each page |
| `src/components`, `src/layouts` | What the pages are made of. School, business and skills are in `Facts.astro` |
| `src/contact.ts` | Email, LinkedIn and GitHub |
| `src/styles/global.css` | Colors, fonts, buttons |
| `public` | Files that go live as they are. `share.png` is the picture people see when they share a link |

`npm run check` looks for mistakes. `npm run build` makes the finished site in `dist/`.

## The pixel-art version

The other design, with the little game on the home page, is kept in `pixel-art`. It never goes live, and it shows the same games and posts.

```bash
npm run dev:pixel
```

Then open http://localhost:5192. The little game is `pixel-art/src/scripts/scene.ts`, and its sprite sheets are in `pixel-art/src/assets/scene`.
