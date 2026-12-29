/*
 * Small visual effects shared by every page. No dependencies.
 *
 *   1. Header:  adds .is-compact once the page is scrolled (styles in _header.scss).
 *   2. Fades:   adds .animated to .animate-on-scroll elements as they come into view.
 *   3. Stats:   counts up the numbers in .igdadc-stats like a results screen.
 *
 */
(function () {
    "use strict";

    // Running twice would count the same numbers twice ("43" would end up as "430").
    if (window.siteEffectsLoaded) return;
    window.siteEffectsLoaded = true;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---------------------------------------------------------------------
    // 1. Header
    // ---------------------------------------------------------------------

    // Two different points, so the header can't flicker between sizes.
    const COMPACT_AFTER = 60;
    const FULL_BEFORE = 20;

    function setupHeader() {
        const header = document.querySelector(".header");
        if (!header) return;

        function update() {
            if (window.scrollY > COMPACT_AFTER) {
                header.classList.add("is-compact");
            } else if (window.scrollY < FULL_BEFORE) {
                header.classList.remove("is-compact");
            }
        }

        window.addEventListener("scroll", update, { passive: true });
        update();
    }

    // ---------------------------------------------------------------------
    // 2. Fades
    // ---------------------------------------------------------------------

    function setupFades() {
        const items = document.querySelectorAll(".animate-on-scroll");
        if (!items.length) return;

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("animated");
                observer.unobserve(entry.target);
            });
        }, { rootMargin: "0px 0px -10% 0px" });

        items.forEach(item => {
            // Anything already on screen stays put, so it doesn't blink on load.
            if (item.getBoundingClientRect().top < window.innerHeight) {
                item.classList.add("shown");
            } else {
                observer.observe(item);
            }
        });

        document.documentElement.classList.add("effects-ready");
    }

    // ---------------------------------------------------------------------
    // 3. Stats
    // ---------------------------------------------------------------------

    const COUNT_DURATION = 1200;  // ms
    const COUNT_STAGGER = 150;    // ms between stats, left to right
    const COUNT_FROM = 5;         // smaller numbers ("2+") and words ("Free") stay as they are

    // Splits "95", "2+" or "1,200+" into its number and whatever surrounds it.
    function parseStat(stat) {
        const text = stat.textContent.trim();
        const match = text.match(/^(\D*)(\d[\d,]*)(\D*)$/);
        const value = match ? Number(match[2].replace(/,/g, "")) : 0;
        if (value < COUNT_FROM) return null;
        const format = n => match[1] + (match[2].includes(",") ? n.toLocaleString("en-US") : n) + match[3];
        return { text, value, format };
    }

    // Shows 0 on screen while screen readers still get the real number.
    // Returns the function that starts the count, or null if this stat doesn't count.
    function prepare(stat) {
        const parsed = parseStat(stat);
        if (!parsed) return null;

        const real = document.createElement("span");
        real.className = "visually-hidden";
        real.textContent = parsed.text;

        const counter = document.createElement("span");
        counter.setAttribute("aria-hidden", "true");
        counter.textContent = parsed.format(0);

        stat.replaceChildren(real, counter);

        return delay => {
            const start = performance.now() + delay;

            function step(now) {
                const progress = Math.min(Math.max((now - start) / COUNT_DURATION, 0), 1);
                if (progress === 1) {
                    stat.textContent = parsed.text;
                    return;
                }
                const eased = 1 - Math.pow(1 - progress, 3);  // fast, then slows into the total
                counter.textContent = parsed.format(Math.floor(parsed.value * eased));
                requestAnimationFrame(step);
            }

            requestAnimationFrame(step);
        };
    }

    function setupStats() {
        document.querySelectorAll(".igdadc-stats").forEach(bar => {
            // Already scrolled past (page reloaded halfway down): leave the numbers alone.
            if (bar.getBoundingClientRect().bottom < 0) return;

            // Each number starts the moment any part of it is on screen, so a waiting 0 is
            // never visible, even when the bottom edge of the window cuts through the bar.
            const runs = new Map();
            const observer = new IntersectionObserver(entries => {
                entries.filter(entry => entry.isIntersecting).forEach((entry, i) => {
                    observer.unobserve(entry.target);
                    runs.get(entry.target)(i * COUNT_STAGGER);
                });
            });

            bar.querySelectorAll("dd").forEach(stat => {
                const run = prepare(stat);
                if (!run) return;
                runs.set(stat, run);
                observer.observe(stat);
            });
        });
    }

    setupHeader();

    if (!reduceMotion && "IntersectionObserver" in window) {
        setupFades();
        setupStats();
    }
})();