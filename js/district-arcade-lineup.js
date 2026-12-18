/*
 * District Arcade lineup: search, and show the first few games with a "Show all" button.
 * Every game card is already in the HTML (built by tools/build-arcade.mjs). Without
 * JavaScript, the search box and button stay hidden and every game shows.
 *
 * Searching looks through all games, not just the visible ones.
 * Works on any showcase page with the same markup (Cherry Blossom Arcade too).
 */
(function () {
    "use strict";

    const INITIAL = 12;   // games shown before "Show all"

    const section = document.querySelector(".district-arcade-games");
    if (!section) return;

    const cards = Array.from(section.querySelectorAll(".game-card"));
    const searchBox = section.querySelector(".lineup-search");
    const input = section.querySelector("#lineup-search-input");
    const countLine = section.querySelector(".lineup-count");
    const shownEl = section.querySelector("[data-lineup-shown]");
    const totalEl = section.querySelector("[data-lineup-total]");
    const empty = section.querySelector(".lineup-empty");
    const more = section.querySelector(".lineup-more");
    const toggle = section.querySelector("[data-lineup-toggle]");
    if (!cards.length) return;

    // Title and developer of each card, lowercased once for searching.
    const text = new Map(cards.map(card => [card, card.textContent.replace(/\s+/g, " ").toLowerCase()]));

    let expanded = false;
    let query = "";

    function apply() {
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        const searching = words.length > 0;
        const matches = cards.filter(card => words.every(w => text.get(card).includes(w)));

        // While searching, show every match. Otherwise show the first few until expanded.
        const visible = searching || expanded ? matches : matches.slice(0, INITIAL);
        const visibleSet = new Set(visible);
        cards.forEach(card => { card.hidden = !visibleSet.has(card); });

        if (shownEl) shownEl.textContent = visible.length;
        if (totalEl) totalEl.textContent = searching ? matches.length : cards.length;
        if (empty) empty.hidden = matches.length > 0;

        if (more && toggle) {
            more.hidden = searching || cards.length <= INITIAL;
            toggle.textContent = expanded ? "Show fewer games" : `Show all ${cards.length} games`;
            toggle.setAttribute("aria-expanded", String(expanded));
        }
    }

    if (toggle) {
        toggle.addEventListener("click", () => {
            expanded = !expanded;
            apply();
            // When collapsing, bring the lineup heading back into view.
            if (!expanded) section.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    }

    if (input) {
        let timer;
        input.addEventListener("input", () => {
            clearTimeout(timer);
            timer = setTimeout(() => { query = input.value.trim(); apply(); }, 150);
        });
    }

    // A link straight to a game (districtarcade#aurora-sol) should show that game.
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target && cards.indexOf(target) >= INITIAL) expanded = true;

    if (searchBox) searchBox.hidden = false;
    if (countLine) countLine.hidden = false;
    apply();
})();