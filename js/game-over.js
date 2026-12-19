/*
 * 404 page: counts "Continue?" down from 9 like an arcade cabinet, then shows "Insert coin".
 * It never redirects. Visitors choose where to go. Skipped for people who prefer reduced motion.
 */
(function () {
    "use strict";

    const countdown = document.querySelector("#not-found .countdown");
    if (!countdown || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let n = 9;
    const timer = setInterval(() => {
        n--;
        if (n > 0) {
            countdown.textContent = n;
        } else {
            clearInterval(timer);
            countdown.textContent = "Insert coin";
            countdown.classList.add("done");
        }
    }, 1000);
})();
