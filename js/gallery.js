/*
 * Photo gallery: fills every <div class="photo-gallery" data-folder="..."> with
 * the numbered photos in that folder (1.jpg, 2.jpg, ...), stopping at the first
 * number that doesn't exist.
 */
(function () {
    "use strict";

    function loadPhoto(gallery, folder, n) {
        const img = new Image();
        img.alt = `Event photo ${n}`;
        img.onload = () => {
            gallery.appendChild(img);
            loadPhoto(gallery, folder, n + 1);
        };
        img.src = `${folder}/${n}.jpg`;
    }

    document.querySelectorAll(".photo-gallery").forEach(gallery => {
        loadPhoto(gallery, gallery.dataset.folder, 1);
    });
})();
