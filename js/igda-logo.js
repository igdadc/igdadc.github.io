/**
 * IGDA DC logo – star animation
 * No dependencies. Uses the Web Animations API.
 *
 * The header logo works as a normal <img class="logo" src="images/igdadc-logo.svg">.
 * Stars inside an <img> can't be animated, so this script swaps in the SVG itself.
 * If that fails, the <img> just stays. Logos already inline in the page also work:
 *   <svg class="igda-dc-logo"> … <path class="igda-star"> …
 *
 * Optional data-stars attribute on the <img> or <svg>; combine with a space:
 *   data-stars="load"    play once when the logo scrolls into view
 *   data-stars="hover"   play on hover / keyboard focus
 *   data-stars="loop"    twinkle repeatedly, every 4 seconds
 * Default: "load hover" for the header logo, "load" for inline SVGs.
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

    function setup(svg) {
        const stars = Array.from(svg.querySelectorAll('.igda-star'));
        if (!stars.length) return;

        // Make each star rotate/scale around its own center.
        stars.forEach(function (s) {
            s.style.transformBox = 'fill-box';
            s.style.transformOrigin = 'center';
        });

        const modes = (svg.getAttribute('data-stars') || 'load').split(/\s+/);

        // Ignores a new trigger while the stars are still moving.
        let busy = false;
        const play = function () {
            if (busy) return;
            busy = true;
            stars.forEach(function (star, i) {
                star.animate(KEYFRAMES, {
                    duration: DURATION,
                    delay: i * STAGGER,
                    easing: 'cubic-bezier(.34,1.56,.64,1)'
                });
            });
            setTimeout(function () { busy = false; }, DURATION + STAGGER * stars.length);
        };

        if (modes.includes('hover')) {
            const target = svg.closest('a') || svg;
            target.addEventListener('mouseenter', play);
            target.addEventListener('focus', play);
        }

        const loop = modes.includes('loop');
        if (!loop && !modes.includes('load')) return;

        if (!('IntersectionObserver' in window)) {
            play();
            return;
        }

        let timer = null;
        const io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) {
                    play();
                    if (!loop) io.disconnect();
                    else if (!timer) timer = setInterval(play, LOOP_EVERY);
                } else if (loop) {
                    clearInterval(timer);   // don't animate off-screen
                    timer = null;
                }
            });
        }, {threshold: 0.4});
        io.observe(svg);
    }

    // Replaces the header's <img> with the SVG file it points to.
    function inlineLogo(img) {
        return fetch(img.src)
            .then(function (response) {
                if (!response.ok) throw new Error(response.status);
                return response.text();
            })
            .then(function (source) {
                const file = new DOMParser().parseFromString(source, 'image/svg+xml');
                const svg = file.documentElement;
                if (svg.nodeName !== 'svg' || !svg.querySelector('.igda-star')) return;

                svg.setAttribute('class', img.className + ' igda-dc-logo');
                svg.setAttribute('data-stars', img.getAttribute('data-stars') || 'load hover');
                svg.setAttribute('role', 'img');
                svg.setAttribute('aria-label', img.alt);
                svg.removeAttribute('aria-labelledby');
                const title = svg.querySelector('title');
                if (title) title.remove();   // would show as a tooltip on hover

                const inline = document.importNode(svg, true);
                img.replaceWith(inline);
                setup(inline);
            })
            .catch(function () { /* keep the <img> */ });
    }

    function init() {
        document.querySelectorAll('svg.igda-dc-logo').forEach(setup);
        document.querySelectorAll('.header img.logo[src$=".svg"]').forEach(inlineLogo);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();