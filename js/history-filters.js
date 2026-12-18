/*
 * History page filters and search.
 * Every entry is already in the HTML (built by tools/build-history.mjs); this only shows the
 * filter buttons and search box, then hides entries that don't match. Without JavaScript,
 * the controls stay hidden and the whole timeline shows.
 *
 * The chosen filter and search go into the URL (history?filter=game-jam&q=gmu),
 * so a filtered view can be shared or bookmarked.
 */
(function () {
    "use strict";

    const bar = document.querySelector(".history-filters");
    const search = document.querySelector(".history-search");
    const input = document.getElementById("history-search-input");
    const items = Array.from(document.querySelectorAll(".history-item"));
    const years = Array.from(document.querySelectorAll(".history-year-group"));
    const count = document.querySelector("[data-history-count]");
    const empty = document.querySelector(".history-empty");
    if (!bar || !items.length) return;

    const buttons = Array.from(bar.querySelectorAll("button[data-filter]"));
    const valid = new Set(buttons.map(b => b.dataset.filter));

    // Read each entry's text once, lowercased, for searching.
    const text = new Map(items.map(item => [item, item.textContent.replace(/\s+/g, " ").toLowerCase()]));

    let filter = "all";
    let query = "";

    function apply() {
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        let shown = 0;

        items.forEach(item => {
            const kindMatch = filter === "all" || item.dataset.kind === filter;
            const textMatch = words.every(w => text.get(item).includes(w));
            item.hidden = !(kindMatch && textMatch);
            if (!item.hidden) shown++;
        });

        // Hide a whole year when nothing in it is showing.
        years.forEach(section => {
            section.hidden = !section.querySelector(".history-item:not([hidden])");
        });

        buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
        if (count) count.textContent = shown;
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
    apply();
})();