/*
 * History page: renders every entry in data/history.json, newest first, with
 * buttons to filter by category.
 *
 * Every entry, whatever its category, uses the same format:
 *
 *   {
 *     "title":       "District Arcade 2024",            required
 *     "category":    "event" | "initiative" | "election", required
 *     "type":        "game-jam" | "showcase" | "speaker-night" | "other",
 *                                                        events only
 *     "start":       "2024-11-17",                       required: YYYY, YYYY-MM or YYYY-MM-DD
 *     "end":         "2025-03" | "ongoing",              optional, same date formats
 *     "image":       "districtarcadeEnlarged.png",       optional, path inside the images/ folder
 *     "location":    "MLK Library, Washington DC",       optional
 *     "description": "Plain text.",                      optional
 *     "people":      [ { "name": "Jane Doe", "role": "President" } ],
 *                                                        optional: board members, speakers, organizers
 *     "links":       [ { "label": "Event page", "href": "district-arcade-2024.html" } ]
 *                                                        optional
 *   }
 */
(function () {
    "use strict";

    const DATA_URL = "data/history.json";
    const IMAGE_FOLDER = "images/";

    const CATEGORIES = {
        event:      "Event",
        initiative: "Initiative",
        election:   "Board Election",
    };

    const EVENT_TYPES = {
        "game-jam":      "Game Jam",
        "showcase":      "Showcase",
        "speaker-night": "Speaker Night",
        "other":         "Other",
    };

    // Filter buttons above the list, in order.
    const FILTERS = [
        { label: "All",         matches: () => true },
        { label: "Showcases",   matches: entry => entry.type === "showcase" },
        { label: "Game Jams",   matches: entry => entry.type === "game-jam" },
        { label: "Initiatives", matches: entry => entry.category === "initiative" },
    ];

    // Totals shown at the top of the page. Only events that have already started are counted.
    const SUMMARY = [
        { label: "Showcases", matches: entry => entry.type === "showcase" },
        { label: "Game Jams", matches: entry => entry.type === "game-jam" },
    ];

    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const list = document.getElementById("history-list");
    const filters = document.getElementById("history-filters");
    const summary = document.getElementById("history-summary");

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    // "2024" -> "2024-00-00" so partial dates sort after full dates in the same year/month.
    function sortKey(date) {
        const [year, month = "00", day = "00"] = date.split("-");
        return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }

    // "2024-11-17" -> "Nov 17, 2024", "2024-11" -> "Nov 2024", "2024" -> "2024"
    function formatDate(date) {
        if (date === "ongoing") {
            return "Ongoing";
        }
        const [year, month, day] = date.split("-");
        if (!month) {
            return year;
        }
        const monthName = MONTHS[Number(month) - 1];
        return day ? `${monthName} ${Number(day)}, ${year}` : `${monthName} ${year}`;
    }

    function formatDates(entry) {
        return entry.end
            ? `${formatDate(entry.start)} – ${formatDate(entry.end)}`
            : formatDate(entry.start);
    }

    // ---------------------------------------------------------------------
    // Rendering
    // ---------------------------------------------------------------------

    function renderEntry(entry) {
        const badges = [`<span class="history-badge ${entry.category}">${CATEGORIES[entry.category] || entry.category}</span>`];
        if (entry.type) {
            badges.push(`<span class="history-badge type">${EVENT_TYPES[entry.type] || escapeHtml(entry.type)}</span>`);
        }

        const meta = [formatDates(entry), entry.location].filter(Boolean).map(escapeHtml).join(" · ");

        const description = entry.description
            ? `<p>${escapeHtml(entry.description)}</p>`
            : "";

        const people = entry.people && entry.people.length
            ? `<ul class="history-people">${entry.people
                .map(p => `<li>${escapeHtml(p.name)}${p.role ? ` – ${escapeHtml(p.role)}` : ""}</li>`)
                .join("")}</ul>`
            : "";

        const links = entry.links && entry.links.length
            ? `<p class="history-links">${entry.links
                .map(l => `<a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a>`)
                .join(" · ")}</p>`
            : "";

        const image = entry.image
            ? `<img class="history-image" src="${escapeHtml(IMAGE_FOLDER + entry.image)}" alt="${escapeHtml(entry.title)}" loading="lazy">`
            : "";

        return `
            <article class="history-entry${image ? " has-image" : ""}" data-category="${escapeHtml(entry.category)}">
                ${image}
                <div class="history-body">
                    <div class="history-badges">${badges.join("")}</div>
                    <h3>${escapeHtml(entry.title)}</h3>
                    <p class="history-meta">${meta}</p>
                    ${description}
                    ${people}
                    ${links}
                </div>
            </article>`;
    }

    // Entries grouped under a heading per start year.
    function renderList(entries) {
        let html = "";
        let currentYear = null;
        entries.forEach(entry => {
            const year = entry.start.slice(0, 4);
            if (year !== currentYear) {
                html += `<h2 class="history-year">${year}</h2>`;
                currentYear = year;
            }
            html += renderEntry(entry);
        });
        list.innerHTML = html || "<p>No entries yet.</p>";
    }

    function renderSummary(entries) {
        const today = new Date().toISOString().slice(0, 10);
        const hosted = entries.filter(entry => sortKey(entry.start) <= today);
        summary.innerHTML = SUMMARY
            .map(item => `
                <div class="history-stat">
                    <span class="history-stat-number">${hosted.filter(item.matches).length}</span>
                    <span class="history-stat-label">${item.label}</span>
                </div>`)
            .join("");
    }

    function renderFilters(onChange) {
        filters.innerHTML = FILTERS
            .map((filter, i) => `<button type="button" class="btn btn-sm ${i === 0 ? "btn-dark" : "btn-outline-dark"}" data-filter="${i}">${filter.label}</button>`)
            .join("");

        filters.addEventListener("click", event => {
            const button = event.target.closest("button");
            if (!button) {
                return;
            }
            filters.querySelectorAll("button").forEach(b => {
                b.classList.toggle("btn-dark", b === button);
                b.classList.toggle("btn-outline-dark", b !== button);
            });
            onChange(FILTERS[button.dataset.filter]);
        });
    }

    // ---------------------------------------------------------------------
    // Load
    // ---------------------------------------------------------------------

    fetch(DATA_URL)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return response.json();
        })
        .then(entries => {
            entries.sort((a, b) => sortKey(b.start).localeCompare(sortKey(a.start)));
            renderSummary(entries);
            renderFilters(filter => renderList(entries.filter(filter.matches)));
            renderList(entries);
        })
        .catch(error => {
            list.innerHTML = `<p class="notice">Could not load the history (${escapeHtml(error.message)}).</p>`;
            console.error(error);
        });
})();
