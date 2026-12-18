/*
 * DMV Indies page: filter buttons and search.
 * Every game is already in the HTML (built by tools/build-games.mjs). This only shows the
 * filters and search box, then hides games that don't match. Without JavaScript, the controls
 * stay hidden and every game shows.
 *
 * Filters cover status (Out Now, Coming Soon...), where the game lives (Steam, itch.io, the web)
 * and the showcase badge. The filter and search go into the URL (dmv-games?filter=itch&q=puzzle),
 * so a filtered view can be shared or bookmarked.
 */
(function () {
    "use strict";

    const bar = document.querySelector(".games-filters");
    const search = document.querySelector(".games-search");
    const input = document.getElementById("games-search-input");
    const countLine = document.querySelector(".games-count");
    const shownEl = document.querySelector("[data-games-shown]");
    const empty = document.querySelector(".games-empty");
    const cards = Array.from(document.querySelectorAll(".games-list .game-card"));
    const sections = Array.from(document.querySelectorAll(".games-list .games-section"));
    if (!bar || !cards.length) return;

    const buttons = Array.from(bar.querySelectorAll("button[data-filter]"));
    const valid = new Set(buttons.map(b => b.dataset.filter));

    // Title, developer and blurb of each card, lowercased once for searching.
    const text = new Map(cards.map(card => [card, card.textContent.replace(/\s+/g, " ").toLowerCase()]));

    let filter = "all";
    let query = "";

    function matchesFilter(card) {
        if (filter === "all") return true;
        if (filter === "showcase") return card.dataset.showcase === "true";
        return card.dataset.status === filter || card.dataset.platform === filter;
    }

    function apply() {
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        let shown = 0;

        cards.forEach(card => {
            const match = matchesFilter(card) && words.every(w => text.get(card).includes(w));
            card.hidden = !match;
            if (match) shown++;
        });

        // Hide a whole section (heading included) when none of its games are showing.
        sections.forEach(section => {
            section.hidden = !section.querySelector(".game-card:not([hidden])");
        });

        buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
        if (shownEl) shownEl.textContent = shown;
        if (empty) empty.hidden = shown > 0;

        const url = new URL(window.location.href);
        filter === "all" ? url.searchParams.delete("filter") : url.searchParams.set("filter", filter);
        query ? url.searchParams.set("q", query) : url.searchParams.delete("q");
        history.replaceState(null, "", url);
    }

    bar.addEventListener("click", event => {
        const button = event.target.closest("button[data-filter]");
        if (!button) return;
        filter = button.dataset.filter;
        apply();
    });

    if (input) {
        let timer;
        input.addEventListener("input", () => {
            clearTimeout(timer);
            timer = setTimeout(() => { query = input.value.trim(); apply(); }, 150);
        });
    }

    // Start from the URL, if it has a filter or search.
    const params = new URLSearchParams(window.location.search);
    filter = valid.has(params.get("filter")) ? params.get("filter") : "all";
    query = (params.get("q") || "").trim();
    if (input) input.value = query;

    bar.hidden = false;
    if (search) search.hidden = false;
    if (countLine) countLine.hidden = false;
    apply();
})();
