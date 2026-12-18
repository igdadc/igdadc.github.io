/*
 * Shared site layout: builds the navbar and footer for every page and loads
 * the scripts every page needs (Bootstrap and Font Awesome).
 *
 * Every page follows this skeleton (see template.html):
 *
 *     <body id="page-top">
 *         <div class="page">
 *             <div id="site-navbar"></div>
 *             <main class="page-content"> ... </main>
 *             <div id="site-footer"></div>
 *         </div>
 *         <script src="js/layout.js"></script>
 *     </body>
 *
 * To change a link, edit NAV_LINKS / SOCIAL_LINKS below.
 */
(function () {
    "use strict";

    // ---------------------------------------------------------------------
    // Configuration
    // ---------------------------------------------------------------------

    const BRAND = {
        name: "IGDA DC",
        logo: "images/igdadc-logo.svg",
        home: "index.html",
    };

    // external: true opens the link in a new tab.
    // An entry with `items` instead of `href` becomes a dropdown menu.
    const NAV_LINKS = [
        { label: "DMV Indies",            href: "DMV-indies.html" },
        { label: "Local Game Dev Groups", href: "groups.html" },
        { label: "History",               href: "history.html" },
        { label: "Events",          href: "https://www.meetup.com/igda-dc/", external: true },
        { label: "Discord",         href: "https://discord.gg/upXHsdDuQg",   external: true },
        { label: "District Arcade", href: "districtarcade.html" }
    ];

    // `name` is both the brand color class (see site.css) and the Font Awesome brand icon.
    const SOCIAL_LINKS = [
        { name: "facebook", href: "https://www.facebook.com/dcigda/" },
        { name: "twitter",  href: "https://twitter.com/IGDA_DC" },
        { name: "meetup",   href: "https://www.meetup.com/igda-dc/" },
        { name: "discord",  href: "https://discord.gg/upXHsdDuQg" },
    ];

    const CONTACT_EMAIL = "igda.dc@gmail.com";

    const SCRIPTS = [
        { src: "https://kit.fontawesome.com/a1ab6beaa7.js", crossOrigin: "anonymous" },
        { src: "https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/js/bootstrap.bundle.min.js" },
    ];

    // ---------------------------------------------------------------------
    // Builders
    // ---------------------------------------------------------------------

    function isHomePage() {
        const page = window.location.pathname.split("/").pop();
        return page === "" || page === BRAND.home;
    }

    function linkAttributes(link) {
        const target = link.external ? ' target="_blank"' : "";
        return `href="${link.href}"${target} rel="noopener noreferrer"`;
    }

    function navDropdown(menu) {
        const items = menu.items
            .map(item => `<li><a class="dropdown-item" ${linkAttributes(item)}>${item.label}</a></li>`)
            .join("");
        return `<li class="nav-item dropdown">` +
            `<a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">${menu.label}</a>` +
            `<ul class="dropdown-menu dropdown-menu-end">${items}</ul>` +
            `</li>`;
    }

    function navLink(link) {
        if (link.items) {
            return navDropdown(link);
        }
        return `<li class="nav-item"><a class="nav-link" ${linkAttributes(link)}>${link.label}</a></li>`;
    }

    function buildNavbar() {
        // On the home page the logo scrolls to the top instead of reloading.
        const brandHref = isHomePage() ? "#page-top" : BRAND.home;

        return `
        <nav id="site-navbar" class="navbar navbar-custom fixed-top navbar-expand-lg">
            <div class="container px-5">
                <a class="navbar-brand" href="${brandHref}"><img src="${BRAND.logo}" alt="IGDA DC logo"></a>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarResponsive" aria-controls="navbarResponsive" aria-expanded="false" aria-label="Toggle navigation"><span class="navbar-toggler-icon"></span></button>
                <div class="collapse navbar-collapse" id="navbarResponsive">
                    <ul class="navbar-nav ms-auto">
                        ${NAV_LINKS.map(navLink).join("\n                        ")}
                    </ul>
                </div>
            </div>
        </nav>`;
    }

    function socialButton(social) {
        return `<a class="holder ${social.name}" href="${social.href}" aria-label="${social.name}"><i class="fa-brands fa-${social.name}"></i></a>`;
    }

    function buildFooter() {
        return `
        <footer id="site-footer">
            <div class="content">
                <div class="top row">
                    <div class="left col-lg-6 col-md-12 col-sm-12">
                        <div class="logo-container">
                            <img class="logo"src="images/LogoIconBanner.png" alt="IGDA DC logo">
                        </div>
                        <div class="links-container row">
                            <div class="links col-lg-4 col-md-12 col-sm-12">
                                <h3>Links</h3>
                                <ul>
                                    <li><a href="DMV-indies.html">DMV Indies</a></li>
                                    <li><a href="groups.html">Local Game Dev Groups</a></li>
                                    <li><a href="history.html">History</a></li>
                                </ul>
                            </div>    
                                
                            <div class="links col-lg-4 col-md-12 col-sm-12">
                                <h3>Events</h3>
                                <ul>
                                    <li><a href="districtarcade.html">District Arcade</a></li>
                                    <li><a href="cherryblossomarcade.html">Cherry Blossom Arcade</a></li>
                                </ul>
                            </div>
                            
                            <div class="links col-lg-4 col-md-12 col-sm-12">
                                <h3>Contact</h3>
                                <ul>
                                    <li><a href="mailto:${CONTACT_EMAIL}">Contact Us</a></li>
                                </ul>
                            </div>
                        </div>    
                    </div>
                                                    
                    <div class="right col-lg-6 col-md-12 col-sm-12">
                        <div class="social-links">
                            ${SOCIAL_LINKS.map(socialButton).join("\n                ")}
                        </div>
                    </div>
                </div>
            </div>
        
            <div class="bottom">
                <div class="content">
                    <p>© 2026 <a target="_blank" href="https://www.igda.org">IGDA DC</a>, a chapter of the International Game Developers Association</p>
                </div>
            </div>
        </footer>`;
    }

    // ---------------------------------------------------------------------
    // Mount
    // ---------------------------------------------------------------------

    function mount(placeholderId, html) {
        const placeholder = document.getElementById(placeholderId);
        if (placeholder) {
            placeholder.outerHTML = html.trim();
        }
    }

    function loadScript({ src, crossOrigin }) {
        const script = document.createElement("script");
        script.src = src;
        if (crossOrigin) {
            script.crossOrigin = crossOrigin;
        }
        document.head.appendChild(script);
    }

    // mount("site-navbar", buildNavbar());
    mount("site-footer", buildFooter());
    SCRIPTS.forEach(loadScript);
})();
