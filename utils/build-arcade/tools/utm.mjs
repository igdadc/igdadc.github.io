/*
 * UTM tags for links from igdadc.org to developers' game pages.
 * Shared by build-games.mjs and build-arcade.mjs so every page tags links the same way.
 *
 * Example: https://store.steampowered.com/app/4594090/
 *   -> https://store.steampowered.com/app/4594090/?utm_source=igdadc&utm_medium=referral&utm_campaign=dmv-indies&utm_content=mage-farm
 *
 * utm_source   who sent the visit (always igdadc)
 * utm_medium   what kind of link it is (always referral)
 * utm_campaign which page or event it came from (dmv-indies, district-arcade-2026, ...)
 * utm_content  which game card was clicked (the card's id)
 *
 * Developers see these in Steamworks' UTM Analytics, itch.io and their own site analytics.
 * Links that already carry UTM tags are left alone.
 */
export const UTM = { source: "igdadc", medium: "referral" };

export function withUtm(url, campaign, content) {
    if (!url) return url;
    let u;
    try { u = new URL(url); } catch { return url; }            // not a full URL: leave it
    if (!/^https?:$/.test(u.protocol)) return url;              // only web links
    if ([...u.searchParams.keys()].some(k => k.startsWith("utm_"))) return url;

    u.searchParams.set("utm_source", UTM.source);
    u.searchParams.set("utm_medium", UTM.medium);
    if (campaign) u.searchParams.set("utm_campaign", campaign);
    if (content) u.searchParams.set("utm_content", content);
    return u.toString();
}