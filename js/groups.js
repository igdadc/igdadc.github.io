/*
 * Groups page filter.
 * Every group card is already in the HTML; this only shows the filter buttons and hides
 * cards that don't match. Without JavaScript, the buttons stay hidden and every card shows.
 *
 * A card matches a filter when the filter's word is in the card's data-tags.
 * "all" shows everything. The chosen filter is kept in the URL (groups?filter=baltimore),
 * so a filtered view can be shared or bookmarked.
 */
(function () {
    "use strict";

    const bar = document.querySelector(".groups-filters");
    const cards = Array.from(document.querySelectorAll(".group-card"));
    const count = document.querySelector("[data-groups-count]");
    const empty = document.querySelector(".groups-empty");
    if (!bar || !cards.length) return;

    const buttons = Array.from(bar.querySelectorAll("button[data-filter]"));
    const valid = new Set(buttons.map(b => b.dataset.filter));

    function apply(filter) {
        if (!valid.has(filter)) filter = "all";

        let shown = 0;
        cards.forEach(card => {
            const tags = (card.dataset.tags || "").split(/\s+/);
            const match = filter === "all" || tags.includes(filter);
            card.hidden = !match;
            if (match) shown++;
        });

        buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
        if (count) count.textContent = shown;
        if (empty) empty.hidden = shown > 0;

        // Keep the filter in the address bar without adding a history entry per click.
        const url = new URL(window.location.href);
        if (filter === "all") url.searchParams.delete("filter");
        else url.searchParams.set("filter", filter);
        history.replaceState(null, "", url);
    }

    bar.addEventListener("click", event => {
        const button = event.target.closest("button[data-filter]");
        if (button) apply(button.dataset.filter);
    });

    bar.hidden = false;
    apply(new URLSearchParams(window.location.search).get("filter") || "all");
})();