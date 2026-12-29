# IGDA DC Website README
This explains what you need to build, develop and maintain the IGDA DC website, [igdadc.org](https://www.igdadc.org). The site is plain HTML with a little JavaScript. There's no framework and no database: what's in this repository is what the website shows.

Most pages you edit by hand. The **game lists** are the exception: you add a game to a data file, run a command, and a small tool writes the game cards into the page for you. Most of this README is about that.

---

## Things Needed
* **NodeJS**, version 18 or newer ([nodejs.org](https://nodejs.org), choose the "LTS" download). It runs the build tools and comes with **npm**, which runs our commands. To check it's installed, open a terminal and type `node -v`. You should see something like `v20.11.0`.
* **GitHub account** with access to this repository. Pushing changes to GitHub is how the site goes live.
* **Git**, to copy the repository to your computer and send changes back. [GitHub Desktop](https://desktop.github.com) is the easiest way if you're new to Git.
* **A code editor.** [VS Code](https://code.visualstudio.com) is free and works well.

**First time only:** after copying the repository to your computer, open a terminal in its folder and run:

```bash
npm install
```

This downloads Sass (the stylesheet tool) and anything else listed in `package.json`. The game tools themselves don't need anything extra.

---

## Tools Used

| Tool | What it does here |
|---|---|
| **GitHub Pages** | Hosts the site. Every push to the main branch goes live within a few minutes. |
| **Bootstrap** | Base layout and styling (grid, spacing, `.visually-hidden`, etc.). |
| **Sass (SCSS)** | Our own styles. Edit the `.scss` files in `scss/`, never the `.css` files in `css/`; those are generated. |
| **npm scripts** | Short commands for building the stylesheets and the game lists (see below). |
| **Build tools** (`tools/`) | Small Node scripts that write game cards into pages from the data files in `data/`. |
| **Mailchimp** | The newsletter signup form on the homepage. |
| **Meetup and Discord** | Where events and the community live. The site links out to them. |

### Where things are

```
index.html, groups.html, history.html ...   the pages
dmv-games.html                              DMV Games list (cards are generated)
district-arcade.html, -2025, -2024          District Arcade, this year and past years (cards are generated)
cherry-blossom-arcade.html, -2025           Cherry Blossom Arcade, this year and past years (cards are generated)
404.html                                    the "Game Over" page shown for broken links
data/                                       the game lists the tools read
tools/                                      the build tools
scss/                                       styles you edit
css/                                        styles Sass generates (don't edit)
js/                                         small scripts: menu, filters, search
images/                                     pictures and logos
sitemap.xml, robots.txt                     for search engines
_config.yml                                 tells GitHub Pages which folders NOT to publish
```

Some files at the root, like `districtarcade.html` and `DMV-indies.html`, are **redirects** from our old addresses. They send anyone using an old link, Google included, to the new page. Don't edit or delete them.

---

## How to update Pages

### The everyday routine
1. **Get the latest version** (Pull in GitHub Desktop, or `git pull`).
2. **Make your change**: edit a page, or add a game to a data file and run its build command.
3. **Preview it on your computer** (see below).
4. **Commit and push.** Include *every* changed file, both the data file *and* the page the tool rewrote. GitHub doesn't run our tools; it only serves the files you push.
5. Wait a few minutes and check the live site.

### Previewing on your computer
Open a terminal in the repository folder and run:

```bash
npx serve
```

Then open the address it prints (usually http://localhost:3000). This works like the live site, including clean addresses like `/groups` instead of `/groups.html`.

### Editing styles
Edit the files in `scss/`, then rebuild the CSS with the Sass command in `package.json` (look under `"scripts"`). Each page has its own partial in `scss/pages/` (for example `_dmv-indies.scss`, `_district-arcade.scss`, `_not-found.scss`), with everything nested under the page's id. Colors come from `scss/modules/_variables.scss` (`$igda-blue`, `$igda-red`, `$igda-offwhite`).

---

### Updating the game lists

Three pages get their game cards from a tool:

| Command | Updates | Reads |
|---|---|---|
| `npm run build:games` | `dmv-games.html` | `data/games.json` |
| `npm run build:district` | `district-arcade.html`, `district-arcade-2025.html`, `district-arcade-2024.html` | `data/district-arcade-2026.json`, `-2025.json`, `-2024.json` |
| `npm run build:cherry` | `cherry-blossom-arcade.html`, `cherry-blossom-arcade-2025.html` | `data/cherry-blossom-arcade-2026.json`, `-2025.json` |

**How it works:** each of these pages has two markers in it:

```html
<!-- games:start -->
   ...the tool writes the game cards here...
<!-- games:end -->
```

The tool only ever replaces what's **between** the markers. Everything else on the page (text, headings, dates, photos) is yours to edit by hand, and the tool won't touch it. Anything you type *between* the markers will be overwritten the next time the tool runs, so don't edit there.

**Looking things up:** when you run a build, the tool first looks up any game it hasn't seen before. It gets the developer, description, cover art and release date from Steam, or the cover art and description from an itch.io or website page. It saves what it finds into the data file, so each game is only looked up once. That's why the data file changes too, and why you commit it along with the page.

Two optional extras go after `--`:

```bash
npm run build:games -- --no-fetch   # don't look anything up; just rebuild from the saved data (fast, works offline)
npm run build:games -- --refresh    # look every game up again, e.g. a game has new art or has come out
```

If you're offline, the tool notices, skips the lookups and builds from what's saved. A failed lookup never deletes data you already have.

---

### Add a game to DMV Games
Open `data/games.json`. It's a list, and each game is one `{ ... }` block separated by commas. Add a block for the new game.

**A Steam game:** you only need the name and the Steam ID (the number in the store link, e.g. `store.steampowered.com/app/`**`123456`**`/A_DMV_Game/`):

```json
{ "name": "A DMV Game", "steamId": 1234567 }
```

**A game on itch.io or its own website:** use `link` instead of `steamId`:

```json
{ "name": "Fruit Punch", "developer": "GMU GADIG", "link": "https://gadig.itch.io/fruit-punch" }
```

Then run `npm run build:games`.

Optional fields you can add to any game:

| Field | What it does |
|---|---|
| `"status"` | Which section the game appears in: `"featured"`, `"released"` (Out Now), `"coming-soon"`, `"earlier"` (Earlier Releases) or `"in-development"`. Leave it out and the tool decides (see below). |
| `"developer"` | The studio or person's name. Leave it out for Steam games and Steam's name is used. |
| `"blurb"` | A one- or two-sentence description. Leave it out and the store's description is used. |
| `"image"` | A picture address to use for the card, if the store's art is missing or wrong. |
| `"priority"` | Order within a section. `1` comes before `2`. |

**What you type always wins** over what the tool looks up.

**If you don't set a status:**
* Steam games marked "coming soon" go under **Coming Soon**.
* Steam games released in the last 18 months go under **Out Now**, and older ones under **Earlier Releases**.
* YouTube-only games go under **Still in Development**.
* Other linked games go under **Out Now**. If one is really a prototype, set `"status": "in-development"`.

**Games without a picture are left off the page.** If the tool can't find art for a game, it lists it at the end ("Left off the page, no image"). Add an `"image"` to that game, or check the link isn't broken.

**After the build, read what it prints:**
* **Numbers for the stats strip**, e.g. `95 games · 71 on Steam · 24 on itch.io · ...`. The stats strip near the top of `dmv-games.html` isn't generated, so update those numbers by hand when they change. Also check the counts in the page title and description at the top of the file.
* **"Different from the store"**: games where the name or developer you typed doesn't match Steam or itch.io. Often that's fine (itch.io shows account usernames, for example), but check it in case a game was renamed.

---

### Add a game to a District Arcade or Cherry Blossom Arcade lineup
Open that event's data file, e.g. `data/district-arcade-2026.json`, and add a block:

```json
{ "title": "A DMV Game", "developer": "A DMV Studio", "link": "https://store.steampowered.com/app/1234567/" }
```

* `link` can be Steam, itch.io, a website, a YouTube video, or `null` if there isn't one yet.
* Optional: `"image"` (a picture to use instead of the one the tool finds) and `"blurb"`.
* Note it's `"title"` here, not `"name"` as in `games.json`.

Then run `npm run build:district` or `npm run build:cherry`.

When it finishes, the tool lists any Steam games from the lineup that aren't on DMV Games yet, so you can add them there too.

### Start a new year for a showcase
When District Arcade 2027 (for example) is announced:

1. **Save this year as an archive.** Copy `district-arcade.html` to `district-arcade-2026.html` and change its text to past tense (see `district-arcade-2025.html` for an example).
2. **Create the new data file**, `data/district-arcade-2027.json`, starting with an empty list: `[]`.
3. **Tell the tool.** Open `tools/build-arcade.mjs` and find `SHOWCASES` near the top. Point the `district-arcade` line at the new data file, and add a line for the archive:
   ```js
   { name: "district-arcade",      data: "data/district-arcade-2027.json", page: "district-arcade.html" },
   { name: "district-arcade-2026", data: "data/district-arcade-2026.json", page: "district-arcade-2026.html" },
   ```
4. **Update `district-arcade.html` by hand**: dates, schedule, and the event details in the `<head>`.
5. **Add the archive page to `sitemap.xml`** (one new `<url>` line).
6. **Point the DMV Games badge at the new event**, if you want: `SHOWCASE` near the top of `tools/build-games.mjs`.
7. Run `npm run build:district`.

---

## Notes
Things that aren't obvious until they bite you:

* **Commit the generated pages.** GitHub only serves files; it never runs our tools.
* **Addresses are case-sensitive** on the live site: `/dmv-games` works, `/DMV-Games` doesn't. Use lowercase with dashes (`district-arcade-2027`) for new pages.
* **Link without `.html`**: `href="groups"`, `href="dmv-games#a-dmv-game"`. Both forms work, but the clean one is what we tell Google is official.
* **Renaming a page?** Leave a redirect at the old address (copy one of the existing redirect files, like `districtarcade.html`, and change the addresses inside), and update `sitemap.xml`. Otherwise old links and Google results break.
* **`404.html` uses addresses that start with `/`** (`/css/styles.css`, not `css/styles.css`), because it can appear at any address. Keep it that way if you edit it.
* **`sitemap.xml`** lists every real page (not the redirects). Add a line when you add a page.
* **`_config.yml`** keeps `data/`, `tools/`, `scss/` and `node_modules/` off the live site. They're still visible in the GitHub repository.
* **Links to games carry tracking tags** (`?utm_source=igdadc...`) so developers can see in their store stats that visitors came from us. The tools add these automatically; see `tools/utm.mjs`.
* **Images from other sites can fail to load** because of their security settings (Ball and Gun is an example). The fix is to save the image into `images/` and set it as the game's `"image"`.
* **Newsletter:** the signup form on the homepage posts to Mailchimp. If the Mailchimp audience changes, get the new form code from Mailchimp: *Audience → Signup forms → Embedded forms*.
* **The header and footer** are still added by `js/layout.js`, so search engines that don't run JavaScript don't see them. Moving them into each page's HTML is on the to-do list.