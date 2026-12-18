/*
 * Mobile menu for the site header.
 *
 * Works with the header markup on every page:
 *   <button class="navbar-toggler" aria-controls="main-menu" aria-expanded="false" ...>
 *   <ul class="main-menu" id="main-menu"> ... </ul>
 * (If the button's aria-controls doesn't match an id, it falls back to the header's .main-menu.)
 *
 * Below the breakpoint, the menu is hidden behind the button. Without JavaScript the menu
 * just stays visible, because the hiding styles only apply once this script adds .menu-ready.
 *
 * Closes on: a second tap of the button, Escape, a tap outside the header, choosing a link,
 * or widening the window past the breakpoint.
 * Load it on every page, after the header:  <script src="js/mobile-menu.js" defer></script>
 */
(function () {
    "use strict";

    // Must match $menu-breakpoint in scss/modules/_mobile-menu.scss (Bootstrap's "lg").
    const DESKTOP = window.matchMedia("(min-width: 992px)");

    const header = document.querySelector(".header");
    const button = header && header.querySelector(".navbar-toggler");
    if (!header || !button) return;

    const menu = document.getElementById(button.getAttribute("aria-controls")) ||
        header.querySelector(".main-menu");
    if (!menu) return;

    // Stop Bootstrap's collapse plugin from also handling this button, if it's loaded.
    button.removeAttribute("data-bs-toggle");
    button.removeAttribute("data-bs-target");

    // Older header markup has Bootstrap's icon instead of the three bars; swap them in.
    if (!button.querySelector(".toggler-bar")) {
        button.innerHTML = '<span class="toggler-bar" aria-hidden="true"></span>'.repeat(3);
    }

    if (!menu.id) menu.id = "main-menu";
    button.setAttribute("aria-controls", menu.id);
    button.setAttribute("aria-expanded", "false");

    function isOpen() {
        return header.classList.contains("menu-open");
    }

    function open() {
        header.classList.add("menu-open");
        button.setAttribute("aria-expanded", "true");
        button.setAttribute("aria-label", "Close menu");
    }

    function close(returnFocus) {
        if (!isOpen()) return;
        header.classList.remove("menu-open");
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", "Open menu");
        if (returnFocus) button.focus();
    }

    button.setAttribute("aria-label", "Open menu");

    button.addEventListener("click", () => {
        isOpen() ? close(false) : open();
    });

    // Choosing a link closes the menu (matters for links to a section on the same page).
    menu.addEventListener("click", event => {
        if (event.target.closest("a")) close(false);
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && isOpen()) close(true);
    });

    document.addEventListener("click", event => {
        if (isOpen() && !header.contains(event.target)) close(false);
    });

    // Going back to desktop width resets the menu.
    DESKTOP.addEventListener("change", event => {
        if (event.matches) close(false);
    });

    // Turn on the mobile styles only now that the menu can be opened.
    header.classList.add("menu-ready");
})();