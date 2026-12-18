/**
 * District Arcade logo – arcade-style sprite animation
 * No dependencies. Uses the Web Animations API.
 *
 * Usage: inline the SVG in the page (not an <img>):
 *   <svg class="district-arcade"> … #alien, #star-left, #star-right …
 *
 * Optional data attributes on the <svg>:
 *   data-march="3"     how many art-pixels the alien walks each way (default 3)
 *   data-tempo="380"   ms per step; lower = faster, like a later wave (default 380)
 *   data-stars="pulse" stars grow and shrink, taking turns (default)
 *   data-stars="spin"  stars spin in opposite directions
 *   data-stars="combo" stars spin and swell to 130% mid-turn, then rest
 */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !Element.prototype.animate) return;

    // Alien: walk right, back through center, left, back – one pixel per beat.
    // Each keyframe is held (steps easing) so it snaps like a sprite, no sliding.
    function marchFrames(n) {
        var xs = [], i;
        for (i = 0; i <= n; i++) xs.push(i);          // 0 .. n
        for (i = n - 1; i >= -n; i--) xs.push(i);     // n-1 .. -n
        for (i = -n + 1; i < 0; i++) xs.push(i);      // back toward 0
        return xs.map(function (x) { return { transform: 'translate(' + x + 'px, 0)' }; });
    }

    // Stars – both effects move in held steps (no smooth tweening) for an arcade feel.
    // pulse: grow to 130% and back, then rest.
    var PULSE = [
        { transform: 'scale(1)',    offset: 0 },
        { transform: 'scale(1.1)',  offset: 0.08 },
        { transform: 'scale(1.2)',  offset: 0.16 },
        { transform: 'scale(1.3)',  offset: 0.24 },
        { transform: 'scale(1.2)',  offset: 0.32 },
        { transform: 'scale(1.1)',  offset: 0.40 },
        { transform: 'scale(1)',    offset: 0.48 },
        { transform: 'scale(1)',    offset: 1 }
    ];
    PULSE.forEach(function (k) { k.easing = 'steps(1, end)'; });
    var PULSE_MS = 2000;

    // spin: one full turn in 24 chunky steps, continuously.
    var SPIN = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }];
    var SPIN_MS = 2400;

    // combo: one stepped turn while swelling to 130% at the halfway point, then a short rest.
    var COMBO = (function () {
        var STEPS = 24, SPIN_SHARE = 0.75, out = [], i;
        for (i = 0; i <= STEPS; i++) {
            var t = i / STEPS;
            var s = 1 + Math.round(3 * Math.sin(Math.PI * t)) / 10;     // 1.0 -> 1.3 -> 1.0 in 0.1 steps
            out.push({ transform: 'rotate(' + (360 * t) + 'deg) scale(' + s + ')',
                offset: t * SPIN_SHARE, easing: 'steps(1, end)' });
        }
        out.push({ transform: 'rotate(360deg) scale(1)', offset: 1 });
        return out;
    })();
    var COMBO_MS = 2600;

    function setup(svg) {
        var alien = svg.querySelector('#alien');
        var stars = [svg.querySelector('#star-left'), svg.querySelector('#star-right')]
            .filter(Boolean);
        var march = parseInt(svg.getAttribute('data-march'), 10) || 3;
        var tempo = parseInt(svg.getAttribute('data-tempo'), 10) || 380;
        var anims = [];

        if (alien) {
            var frames = marchFrames(march);
            anims.push(alien.animate(frames, {
                duration: tempo * frames.length,
                iterations: Infinity,
                easing: 'steps(' + frames.length + ', jump-none)'
            }));
        }

        var mode = svg.getAttribute('data-stars') || 'pulse';
        stars.forEach(function (star, i) {
            star.style.transformBox = 'fill-box';     // scale/rotate around the star's own center
            star.style.transformOrigin = 'center';
            if (mode === 'combo') {
                anims.push(star.animate(COMBO, {
                    duration: COMBO_MS,
                    iterations: Infinity,
                    direction: i ? 'reverse' : 'normal'   // mirrored, like spin
                }));
            } else if (mode === 'spin') {
                anims.push(star.animate(SPIN, {
                    duration: SPIN_MS,
                    iterations: Infinity,
                    easing: 'steps(24, end)',
                    direction: i ? 'reverse' : 'normal'   // stars turn in opposite directions
                }));
            } else {
                anims.push(star.animate(PULSE, {
                    duration: PULSE_MS,
                    iterations: Infinity,
                    delay: i * (PULSE_MS / 2)            // stars take turns
                }));
            }
        });

        // Only run while visible (saves battery, avoids off-screen work).
        if ('IntersectionObserver' in window) {
            anims.forEach(function (a) { a.pause(); });
            new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    anims.forEach(function (a) { e.isIntersecting ? a.play() : a.pause(); });
                });
            }, { threshold: 0.2 }).observe(svg);
        }
    }

    function init() {
        document.querySelectorAll('svg.district-arcade').forEach(setup);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();