#!/usr/bin/env node
/*
 * Fills the games section of each showcase page from its data file.
 *
 *   node tools/build-arcade.mjs                  -> builds every showcase listed in SHOWCASES
 *   node tools/build-arcade.mjs cherry-blossom   -> builds only showcases whose name contains "cherry-blossom"
 *   node tools/build-arcade.mjs district-arcade  -> this year's District Arcade page plus its archive years
 *
 * By default it first looks up images for games that don't have one yet and saves them into the data file.
 *   --no-fetch   build from the saved data only (no network)
 *   --refresh    look up every image again, e.g. after developers change their art
 *
 * Only the part of each page between these two comments is replaced, so edit the rest by hand:
 *   <!-- games:start -->  ...  <!-- games:end -->
 *
 * Each game: { "title": "...", "developer": "optional", "link": "https://...", "image": "optional", "blurb": "optional" }
 * Where each card's image comes from, first match wins:
 *   1. "image" you typed into the data file
 *   2. "fetchedImage" saved by an earlier build:
 *        Steam    -> the game's header image from Steam's store API
 *        itch.io  -> the page's share image (og:image), which is the game's cover art
 *        websites -> the page's share image (og:image or twitter:image), if it has one
 *   3. the same game's image already fetched for DMV Indies (data/games.json)
 *   4. YouTube links -> the video thumbnail (no fetch needed)
 *   5. Steam links -> the old guessable URL (fails for many newer games; only used if a lookup failed)
 * Games with no image get a styled title card.
 * Card links carry UTM tags (tools/utm.mjs); utm_campaign is the data file's name, e.g. district-arcade-2026.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withUtm } from "./utm.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// One line per showcase page. For a new year, point "data" at the new file
// (and save the old page as an archive first, e.g. district-arcade-2026.html, with its own line below).
const SHOWCASES = [
    { name: "district-arcade",            data: "data/district-arcade-2026.json",       page: "district-arcade.html" },
    { name: "district-arcade-2025",       data: "data/district-arcade-2025.json",       page: "district-arcade-2025.html" },
    { name: "district-arcade-2024",       data: "data/district-arcade-2024.json",       page: "district-arcade-2024.html" },
    { name: "cherry-blossom-arcade",      data: "data/cherry-blossom-arcade-2026.json", page: "cherry-blossom-arcade.html" },
    { name: "cherry-blossom-arcade-2025", data: "data/cherry-blossom-arcade-2025.json", page: "cherry-blossom-arcade-2025.html" },
];

const FETCH = !process.argv.includes("--no-fetch");
const REFRESH = process.argv.includes("--refresh");
const filter = process.argv.slice(2).find(a => !a.startsWith("--"));
const selected = SHOWCASES.filter(s => !filter || s.name.includes(filter));
if (!selected.length) {
    console.error(`No showcase matches "${filter}". Options: ${SHOWCASES.map(s => s.name).join(", ")}`);
    process.exit(1);
}
const START = "<!-- games:start -->", END = "<!-- games:end -->";

const esc = (s = "") => String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const slugify = s => s.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const steamId = link => link?.match(/store\.steampowered\.com\/app\/(\d+)/)?.[1] || null;

// Images DMV Indies already fetched from Steam, keyed by app ID.
const knownImages = new Map();
try {
    for (const g of JSON.parse(await fs.readFile(path.join(ROOT, "data/games.json"), "utf8"))) {
        const img = g.image || g.steam?.image;
        if (img) knownImages.set(String(g.steamId), img);
    }
} catch { /* no games.json */ }

const youtubeId = link => link?.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/)?.[1] || null;

function imageFor(g) {
    if (g.image) return g.image;
    const fetched = g.fetchedImage || g.steamImage; // steamImage: saved by older versions of this script
    if (fetched) return fetched;
    const steam = steamId(g.link);
    if (steam && knownImages.has(steam)) return knownImages.get(steam);
    const yt = youtubeId(g.link);
    if (yt) return `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`;
    return steam ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${steam}/header.jpg` : null;
}

const decodeEntities = str => str.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");

async function steamImage(id) {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic&l=english`);
    return (await res.json())?.[id]?.data?.header_image?.split("?")[0] || null;
}

// Reads the share image a page advertises for link previews (itch.io puts the cover art here).
async function pageImage(url) {
    const res = await fetch(url, { headers: { "User-Agent": "IGDA-DC-site-builder (+https://www.igdadc.org/)" }, redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = (await res.text()).slice(0, 200_000); // the <head> is near the top
    for (const key of ["og:image", "og:image:url", "twitter:image", "twitter:image:src"]) {
        const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "i"))?.[0];
        const content = tag?.match(/content=["']([^"']+)["']/i)?.[1];
        if (content) {
            const abs = new URL(decodeEntities(content), res.url).href;
            if (/^https?:/.test(abs)) return abs;
        }
    }
    return null;
}

// Looks up images for games that need one. Returns true if anything changed.
// A failed lookup never removes a saved image; the build just warns and carries on.
async function fetchImages(list, label) {
    const todo = list.filter(g => g.link && !g.image && !youtubeId(g.link) && (REFRESH || !(g.fetchedImage || g.steamImage)));
    if (!todo.length) return false;

    console.log(`Looking up ${todo.length} image${todo.length === 1 ? "" : "s"} for ${label}…`);
    let changed = false;
    for (const [i, g] of todo.entries()) {
        try {
            const id = steamId(g.link);
            const img = id ? await steamImage(id) : await pageImage(g.link);
            if (img) {
                if (img !== g.fetchedImage || g.steamImage) changed = true;
                g.fetchedImage = img;
                delete g.steamImage;
                console.log(`  ✓ ${g.title}`);
            } else {
                console.warn(`  ! no image found for ${g.title} (${g.link})`);
            }
        } catch (e) {
            if (isOffline(e)) {
                console.warn(`  ! Can't reach the internet. Building with saved data (same as --no-fetch).`);
                break;
            }
            console.warn(`  ! ${g.title}: ${e.message}`);
        }
        if (i < todo.length - 1) await new Promise(r => setTimeout(r, 1500)); // be polite to Steam and itch.io
    }
    return changed;
}

// Network-level failures (no connection, DNS) mean every other lookup would fail too.
const isOffline = e => ["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ENETUNREACH", "ETIMEDOUT"].includes(e?.cause?.code);

function linkLabel(link) {
    if (!link) return null;
    if (steamId(link)) return "Steam";
    if (/itch\.io/.test(link)) return "itch.io";
    if (/youtube\.com|youtu\.be/.test(link)) return "Video";
    return "Website";
}

function card(g, campaign) {
    const href = withUtm(g.link, campaign, slugify(g.title));
    const img = imageFor(g);
    const label = linkLabel(g.link);
    const art = img
        ? `<img src="${esc(img)}" alt="${esc(g.title)} key art" width="460" height="215" loading="lazy" decoding="async">`
        : `<div class="game-card-placeholder" aria-hidden="true"><span>${esc(g.title)}</span></div>`;
    const inner = `
                    ${art}
                    <div class="game-card-body">
                        <h3>${esc(g.title)}</h3>
                        ${g.developer ? `<p class="game-dev">${esc(g.developer)}</p>` : ""}${g.blurb ? `
                        <p class="game-blurb">${esc(g.blurb)}</p>` : ""}${label ? `
                        <p class="game-status">${label} →</p>` : ""}
                    </div>`;
    return `            <li class="game-card${g.link ? "" : " no-link"}" id="${slugify(g.title)}">${g.link
        ? `\n                <a href="${esc(href)}" target="_blank" rel="noopener">${inner}\n                </a>`
        : `\n                <div class="game-card-inner">${inner}\n                </div>`}
            </li>`;
}

async function build({ data, page }) {
    const dataFile = path.join(ROOT, data);
    const pageFile = path.join(ROOT, page);
    const raw = JSON.parse(await fs.readFile(dataFile, "utf8"));
    if (FETCH && await fetchImages(raw, data)) {
        await fs.writeFile(dataFile, JSON.stringify(raw, null, 2) + "\n");
    }
    const games = [...raw].sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));

    const block = `${START}
        <ul class="game-grid">
${games.map(g => card(g, path.basename(data, ".json"))).join("\n")}
        </ul>
        ${END}`;

    const html = await fs.readFile(pageFile, "utf8");
    const a = html.indexOf(START), b = html.indexOf(END);
    if (a < 0 || b < 0) throw new Error(`Couldn't find ${START} and ${END} in ${path.basename(pageFile)}`);
    await fs.writeFile(pageFile, html.slice(0, a) + block + html.slice(b + END.length));

    console.log(`Wrote ${games.length} games into ${path.basename(pageFile)} (${games.filter(g => !g.link).length} without a link).`);
    return games;
}

const allGames = [];
for (const showcase of selected) allGames.push(...await build(showcase));

// Point out Steam games that aren't on the DMV Indies list yet.
try {
    const indies = JSON.parse(await fs.readFile(path.join(ROOT, "data/games.json"), "utf8"));
    const known = new Set(indies.map(g => String(g.steamId)));
    const missing = [...new Map(allGames.map(g => [steamId(g.link), g])).values()].filter(g => steamId(g.link) && !known.has(steamId(g.link)));
    if (missing.length) {
        console.log(`\nOn Steam but not on DMV Indies yet (${missing.length}):`);
        missing.forEach(g => console.log(`  ${g.title} (${steamId(g.link)})`));
    }
} catch { /* no games.json, skip */ }
