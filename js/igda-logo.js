/**
 * IGDA DC logo – star animation
 * No dependencies. Uses the Web Animations API.
 *
 * Usage: the SVG must be inline in the page (not an <img>), with
 *   <svg class="igda-dc-logo"> … <path class="igda-star"> …
 *
 * Optional data attributes on the <svg>:
 *   data-stars="load"   play once when the logo scrolls into view (default)
 *   data-stars="hover"  play on hover / keyboard focus
 *   data-stars="loop"   twinkle repeatedly, every 4 seconds
 */
(function () {
    'use strict';

    const reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !Element.prototype.animate) return;

    // One "pop and spin": a 72° turn lands a 5-point star back on itself.
    const KEYFRAMES = [
        {transform: 'scale(1) rotate(0deg)', offset: 0},
        {transform: 'scale(1.3) rotate(36deg)', offset: 0.45},
        {transform: 'scale(0.95) rotate(72deg)', offset: 0.8},
        {transform: 'scale(1) rotate(72deg)', offset: 1}
    ];
    const DURATION = 700;   // ms per star
    const STAGGER = 140;    // ms between stars (left, top, right)
    const LOOP_EVERY = 4000;

    function play(stars) {
        stars.forEach(function (star, i) {
            star.animate(KEYFRAMES, {
                duration: DURATION,
                delay: i * STAGGER,
                easing: 'cubic-bezier(.34,1.56,.64,1)'
            });
        });
    }

    function setup(svg) {
        const stars = Array.prototype.slice.call(svg.querySelectorAll('.igda-star'));
        if (!stars.length) return;

        // Make each star rotate/scale around its own center.
        stars.forEach(function (s) {
            s.style.transformBox = 'fill-box';
            s.style.transformOrigin = 'center';
        });

        const mode = svg.getAttribute('data-stars') || 'load';

        if (mode === 'hover') {
            let busy = false;
            const trigger = function () {
                if (busy) return;
                busy = true;
                play(stars);
                setTimeout(function () {
                    busy = false;
                }, DURATION + STAGGER * stars.length);
            };
            const target = svg.closest('a') || svg;
            target.addEventListener('mouseenter', trigger);
            target.addEventListener('focus', trigger);
            return;
        }

        let timer = null;
        const start = function () {
            play(stars);
            if (mode === 'loop' && !timer) {
                timer = setInterval(function () {
                    play(stars);
                }, LOOP_EVERY);
            }
        };
        const stop = function () {
            clearInterval(timer);
            timer = null;
        };

        if (!('IntersectionObserver' in window)) { start(); return; }

        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    start();
                    if (mode === 'load') io.disconnect();
                } else if (mode === 'loop') {
                    stop(); // don't animate off-screen
                }
            });
        }, {threshold: 0.4});
        io.observe(svg);
    }

    function init() {
        document.querySelectorAll('svg.igda-dc-logo').forEach(setup);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();