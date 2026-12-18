#!/usr/bin/env node
/*
 * Fills the games section of dmv-games.html from data/games.json.
 *
 *   node tools/build-games.mjs              -> looks up any new games, then rebuilds the games section
 *   node tools/build-games.mjs --no-fetch   -> builds from the saved data only (no network)
 *   node tools/build-games.mjs --refresh    -> looks up every game again
 *
 * Only the part of the page between these two comments is replaced, so edit the rest by hand:
 *   <!-- games:start -->  ...  <!-- games:end -->
 * That part holds the game sections and the list's structured data, nothing else.
 *
 * Each game is either on Steam or has a link (itch.io, a website, the App Store, a video):
 *   { "name": "...", "steamId": 123456 }
 *   { "name": "...", "link": "https://studio.itch.io/game" }
 * Optional: "status", "developer", "blurb", "image", "priority", "slug".
 *
 * Lookups save what the store or page says into the data file:
 *   Steam games -> "steam": name, developer, blurb, image, release date, coming soon
 *   linked games -> "fetched": title, developer (itch.io only), blurb, image
 * Fields you type yourself always win. The build lists every game where your name or
 * developer differs from the store's, so you can decide which one is right.
 *
 * If a game has no "status", it's worked out:
 *   Steam: coming soon -> Coming Soon, released in the last 18 months -> Out Now, older -> Earlier Releases
 *   videos -> Still in Development, other links -> Out Now
 *
 * Games without an image (from the store, the page, or one you typed) are left off the page,
 * and the build lists them so you can add an "image" or fix the link.
 *
 * Games that were shown at the showcase in SHOWCASE (below) get a badge.
 * Card links carry UTM tags (tools/utm.mjs) so developers can see visits from this page.
 * The build prints the numbers for the stats strip so you can update it by hand.
 * No dependencies. Needs Node 18+.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { withUtm } from "./utm.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.igdadc.org";
const DATA = path.join(ROOT, "data/games.json");
const PAGE = path.join(ROOT, "dmv-games.html");
const START = "<!-- games:start -->", END = "<!-- games:end -->";

const SECTIONS = [
    { status: "featured",       heading: "Featured",            intro: "Games from our community we're especially excited about right now." },
    { status: "released",       heading: "Out Now",             intro: "Recent releases from DMV developers. Go play them." },
    { status: "coming-soon",    heading: "Coming Soon",         intro: "Wishlist these now. Wishlists matter a lot to indie developers." },
    { status: "earlier",        heading: "Earlier Releases",    intro: "Games from DMV developers that have been out a while." },
    { status: "in-development", heading: "Still in Development", intro: "Projects that are still being built." },
];
const STATUS_LABEL = {
    "featured": "Featured", "released": "Out now", "coming-soon": "Coming soon",
    "earlier": "Out now", "in-development": "In development",
};

// A small badge on games that were shown at this showcase.
const SHOWCASE = { file: "data/district-arcade-2026.json", label: "District Arcade 2026" };

// utm_campaign for links on this page. See tools/utm.mjs.
const UTM_CAMPAIGN = "dmv-games";

// ---------- helpers ----------

const esc = (s = "") => String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const slugify = s => s.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const displayName = s => s.replace(/_/g, " ");
// Lowercase letters and digits only, for comparing names that differ in punctuation or "The".
const simple = s => (s || "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");

const steamIdOf = link => link?.match(/store\.steampowered\.com\/app\/(\d+)/)?.[1] || null;
const youtubeId = link => link?.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/)?.[1] || null;

const linkFor = g => g.steamId ? `https://store.steampowered.com/app/${g.steamId}/` : g.link;

// Where the game lives, for the card's tag and the filters.
function platformFor(g) {
    if (g.steamId) return { key: "steam", label: "Steam" };
    if (/itch\.io/.test(g.link)) return { key: "itch", label: "itch.io" };
    if (/apps\.apple\.com/.test(g.link)) return { key: "web", label: "App Store" };
    if (youtubeId(g.link)) return { key: "web", label: "Video" };
    return { key: "web", label: "Website" };
}

// Stand-in images some sites advertise (e.g. via.placeholder.com) don't count as art.
const isPlaceholder = url => /placeholder|placehold\.|dummyimage/i.test(url || "");

function imageFor(g) {
    if (g.image) return g.image;
    if (g.steamId) return g.steam?.image || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.steamId}/header.jpg`;
    if (g.fetched?.image && !isPlaceholder(g.fetched.image)) return g.fetched.image;
    const yt = youtubeId(g.link);
    return yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null;
}
const devFor = g => g.developer || g.steam?.developer || g.fetched?.developer || null;
const blurbFor = g => g.blurb || g.steam?.blurb || g.fetched?.blurb || null;
const releaseFor = g => g.releaseDate || g.steam?.releaseDate || null;

function statusFor(g) {
    if (g.status) return g.status;
    if (g.steamId) {
        const release = releaseFor(g);
        if (g.steam?.comingSoon || !release) return "coming-soon";
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - 18);
        return release >= cutoff.toISOString().slice(0, 10) ? "released" : "earlier";
    }
    return youtubeId(g.link) ? "in-development" : "released";
}

const sortGames = games => [...games].sort((a, b) =>
    SECTIONS.findIndex(s => s.status === a.status) - SECTIONS.findIndex(s => s.status === b.status) ||
    (a.priority ?? 1) - (b.priority ?? 1) ||
    (releaseFor(b) || "").localeCompare(releaseFor(a) || "") ||
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }));

// ---------- the generated part of the page ----------

function card(g, shown) {
    const name = displayName(g.name);
    const dev = devFor(g);
    const blurb = blurbFor(g);
    const art = `<img src="${esc(imageFor(g))}" alt="${esc(name)} key art" width="460" height="215" loading="lazy" decoding="async">`;
    const badge = shown ? `<span class="game-badge">${esc(SHOWCASE.label)}</span>` : "";
    return `                    <li class="game-card" id="${g.slug}" data-status="${g.status}" data-platform="${g.platform.key}"${shown ? ' data-showcase="true"' : ""}>
                        <a href="${esc(withUtm(linkFor(g), UTM_CAMPAIGN, g.slug))}" target="_blank" rel="noopener">
                            ${art}
                            <div class="game-card-body">
                                <h3>${esc(name)}</h3>${dev ? `
                                <p class="game-dev">${esc(dev)}</p>` : ""}${blurb ? `
                                <p class="game-blurb">${esc(blurb)}</p>` : ""}
                                <p class="game-tags"><span class="game-status status-${g.status}">${esc(STATUS_LABEL[g.status])}</span><span class="game-platform">${esc(g.platform.label)}</span>${badge}</p>
                            </div>
                        </a>
                    </li>`;
}

function gamesBlock(games, isShown) {
    const url = `${SITE}/dmv-games`;
    const present = SECTIONS.filter(s => games.some(g => g.status === s.status));

    const sections = present.map(s => `
                <section class="games-section" id="${s.status}" data-status="${s.status}">
                    <h2>${esc(s.heading)}</h2>
                    <p>${esc(s.intro)}</p>
                    <ul class="game-grid${s.status === "featured" ? " game-grid-featured" : ""}">
${games.filter(g => g.status === s.status).map(g => card(g, isShown(g))).join("\n")}
                    </ul>
                </section>`).join("\n");

    const ld = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "DMV Indie Games",
        "url": url,
        "numberOfItems": games.length,
        "itemListElement": games.map((g, i) => ({
            "@type": "ListItem", "position": i + 1, "url": `${url}#${g.slug}`, "name": displayName(g.name),
            "item": {
                "@type": "VideoGame", "name": displayName(g.name), "sameAs": linkFor(g),
                "image": imageFor(g),
                ...(devFor(g) && { "author": { "@type": "Organization", "name": devFor(g) } }),
            },
        })),
    }, null, 4).replace(/</g, "\\u003c").replace(/^/gm, "                    ");

    return `${START}
                <!-- Generated by tools/build-games.mjs from data/games.json. Edit the data, then rebuild. -->${sections}

                <script type="application/ld+json">
${ld}
                </script>
                ${END}`;
}

// ---------- lookups ----------

const decode = s => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/<[^>]+>/g, "").trim();

const isOffline = e => ["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ENETUNREACH", "ETIMEDOUT"].includes(e?.cause?.code);

async function lookupSteam(g) {
    const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${g.steamId}&l=english&cc=us`);
    const d = (await res.json())?.[g.steamId]?.data;
    if (!d) return null;
    const parsed = d.release_date?.date && !d.release_date.coming_soon ? new Date(d.release_date.date + " 12:00 UTC") : null;
    return {
        name: d.name || null,
        developer: d.developers?.[0] || null,
        blurb: d.short_description ? decode(d.short_description) : null,
        image: d.header_image ? d.header_image.split("?")[0] : null,
        releaseDate: parsed && !isNaN(parsed) ? parsed.toISOString().slice(0, 10) : null,
        comingSoon: Boolean(d.release_date?.coming_soon),
    };
}

// Reads what a page says about itself for link previews. itch.io titles read "Game by Developer".
async function lookupPage(g) {
    const res = await fetch(g.link, { headers: { "User-Agent": "IGDA-DC-site-builder (+https://www.igdadc.org/)" }, redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = (await res.text()).slice(0, 200_000); // the <head> is near the top
    const meta = (...keys) => {
        for (const key of keys) {
            const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "i"))?.[0];
            const content = tag?.match(/content=["']([^"']*)["']/i)?.[1];
            if (content) return decode(content);
        }
        return null;
    };
    let title = meta("og:title", "twitter:title") || decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "") || null;
    let developer = null;
    if (/itch\.io/.test(res.url)) {
        const page = decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "");
        const m = page.match(/^(.*) by (.*?)(?: - itch\.io)?$/);
        if (m) [, title, developer] = m;
    }
    let image = meta("og:image", "og:image:url", "twitter:image", "twitter:image:src");
    if (image) image = new URL(image, res.url).href;
    return {
        title,
        developer,
        blurb: meta("og:description", "description", "twitter:description"),
        image: image && /^https?:/.test(image) ? image : null,
    };
}

// Looks up games that need it. Returns true if anything changed.
// A failed lookup never removes saved data; the build just warns and carries on.
async function lookupAll(games, refresh) {
    const todo = games.filter(g => g.steamId ? (refresh || !g.steam) : (g.link && !youtubeId(g.link) && (refresh || !g.fetched)));
    if (!todo.length) return false;

    console.log(`Looking up ${todo.length} game${todo.length === 1 ? "" : "s"}…`);
    let changed = false;
    for (const [i, g] of todo.entries()) {
        try {
            const key = g.steamId ? "steam" : "fetched";
            const next = g.steamId ? await lookupSteam(g) : await lookupPage(g);
            if (!next) {
                console.warn(`  ! nothing found for ${g.name}`);
            } else {
                if (JSON.stringify(next) !== JSON.stringify(g[key])) changed = true;
                g[key] = next;
                console.log(`  ✓ ${g.name}`);
            }
        } catch (e) {
            if (isOffline(e)) {
                console.warn(`  ! Can't reach the internet. Building with saved data (same as --no-fetch).`);
                break;
            }
            console.warn(`  ! ${g.name}: ${e.message}`);
        }
        if (i < todo.length - 1) await new Promise(r => setTimeout(r, 1500)); // be polite to Steam and itch.io
    }
    return changed;
}

// ---------- main ----------

const raw = JSON.parse(await fs.readFile(DATA, "utf8"));

if (!process.argv.includes("--no-fetch") && await lookupAll(raw, process.argv.includes("--refresh"))) {
    await fs.writeFile(DATA, JSON.stringify(raw, null, 2) + "\n");
}

// Only games with art make it onto the page.
const noArt = raw.filter(g => !imageFor(g)).map(g => g.name);
const listed = raw.filter(g => imageFor(g));

const seen = new Set();
const games = sortGames(listed.map(g => ({ ...g, status: statusFor(g), platform: platformFor(g) }))).map((g, i) => {
    let slug = g.slug || slugify(displayName(g.name));
    if (seen.has(slug)) slug = `${slug}-${g.steamId || i}`;
    seen.add(slug);
    return { ...g, slug };
});

// Games shown at the showcase: matched by Steam ID, link, or name.
const shownIds = new Set(), shownLinks = new Set(), shownNames = new Set();
try {
    for (const s of JSON.parse(await fs.readFile(path.join(ROOT, SHOWCASE.file), "utf8"))) {
        const id = steamIdOf(s.link);
        if (id) shownIds.add(id);
        else if (s.link) shownLinks.add(s.link.replace(/\/$/, ""));
        shownNames.add(simple(s.title));
    }
} catch { console.warn(`Couldn't read ${SHOWCASE.file}; building without showcase badges.`); }
const isShown = g => g.steamId
    ? shownIds.has(String(g.steamId))
    : shownLinks.has(g.link.replace(/\/$/, "")) || shownNames.has(simple(g.name));

const page = await fs.readFile(PAGE, "utf8");
const a = page.indexOf(START), b = page.indexOf(END);
if (a < 0 || b < 0) throw new Error(`Couldn't find ${START} and ${END} in ${path.basename(PAGE)}`);
await fs.writeFile(PAGE, page.slice(0, a) + gamesBlock(games, isShown) + page.slice(b + END.length));

const count = st => games.filter(g => g.status === st).length;
const on = key => games.filter(g => g.platform.key === key).length;
console.log(`Wrote ${games.length} games into ${path.basename(PAGE)}.`);
console.log(`For the stats strip: ${games.length} games · ${on("steam")} on Steam · ${on("itch")} on itch.io · ${on("web")} on the web · ` +
    `${count("released") + count("earlier")} out now · ${count("coming-soon")} coming soon · ${games.filter(isShown).length} shown at ${SHOWCASE.label}`);

// Where the data and the store disagree. Your data wins until you change it.
const diffs = [];
for (const g of games) {
    const store = g.steam || g.fetched;
    if (!store) continue;
    const storeName = store.name || store.title;
    if (storeName && simple(storeName) !== simple(g.name)) diffs.push(`  ${g.name}: store calls it "${storeName}"`);
    if (g.developer && store.developer && simple(store.developer) !== simple(g.developer)) diffs.push(`  ${g.name}: developer is "${g.developer}" here, "${store.developer}" on the store`);
}
if (diffs.length) console.log(`\nDifferent from the store (${diffs.length}). Update data/games.json if the store is right:\n${diffs.join("\n")}`);

if (noArt.length) console.log(`\nLeft off the page, no image (${noArt.length}): ${noArt.join(", ")}\nAdd an "image" to data/games.json, or check the link.`);