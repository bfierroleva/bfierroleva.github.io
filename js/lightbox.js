// Photo viewer, companion-photo slideshows and companion-photo sizing.
//
// Markup:
//   <a class="lb-item" data-lb="GROUP" href="FULL.jpg"><img src="THUMB.jpg" alt="…">
//     <span class="lb-cap" hidden>Caption with <i>italics</i></span></a>
// Links with the same data-lb form one group: the viewer moves within that group.
// Gallery items may keep their caption in a <figcaption> next to the link instead.
// Without JavaScript every thumbnail still links to its full-size image.
(function () {
  var es = (document.documentElement.lang || '').indexOf('es') === 0;
  var T = es
    ? { viewer: 'Visor de fotos', close: 'Cerrar', prev: 'Foto anterior', next: 'Foto siguiente' }
    : { viewer: 'Photo viewer', close: 'Close', prev: 'Previous photo', next: 'Next photo' };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Viewer ----------
  var items = Array.prototype.slice.call(document.querySelectorAll('.lb-item'));
  var dialog, img, caption, prevBtn, nextBtn, group = [], current = 0;

  function captionOf(link) {
    var cap = link.querySelector('.lb-cap') || (link.parentNode && link.parentNode.querySelector('figcaption'));
    return cap ? cap.innerHTML : '';
  }

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', T.viewer);
    dialog.innerHTML =
      '<button class="lb-close" type="button" aria-label="' + T.close + '">×</button>' +
      '<button class="lb-prev" type="button" aria-label="' + T.prev + '">‹</button>' +
      '<figure class="lb-figure"><img class="lb-img" alt=""><figcaption class="lb-caption"></figcaption></figure>' +
      '<button class="lb-next" type="button" aria-label="' + T.next + '">›</button>';
    document.body.appendChild(dialog);
    img = dialog.querySelector('.lb-img');
    caption = dialog.querySelector('.lb-caption');
    prevBtn = dialog.querySelector('.lb-prev');
    nextBtn = dialog.querySelector('.lb-next');
    dialog.querySelector('.lb-close').addEventListener('click', function () { dialog.close(); });
    prevBtn.addEventListener('click', function () { show(current - 1); });
    nextBtn.addEventListener('click', function () { show(current + 1); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
  }

  function show(i) {
    current = (i + group.length) % group.length;
    var link = group[current];
    var thumb = link.querySelector('img');
    img.src = link.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    caption.innerHTML = captionOf(link);
  }

  if (items.length && typeof HTMLDialogElement === 'function') {
    build();
    items.forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var name = link.getAttribute('data-lb') || 'default';
        group = items.filter(function (l) { return (l.getAttribute('data-lb') || 'default') === name; });
        var single = group.length < 2;
        prevBtn.hidden = single;
        nextBtn.hidden = single;
        show(group.indexOf(link));
        dialog.showModal();
      });
    });
  }

  // ---------- Companion photos: slideshow ----------
  // A figure with data-cycle and several .lb-item links shows them one at a time,
  // cross-fading every few seconds. It pauses while hovered or focused,
  // while the viewer is open, and never runs if the visitor prefers reduced motion.
  Array.prototype.forEach.call(document.querySelectorAll('[data-cycle]'), function (fig, n) {
    var slides = fig.querySelectorAll('.lb-item');
    if (slides.length < 2) return;
    fig.classList.add('cycling');
    var k = 0, paused = false;
    slides[0].classList.add('active');
    fig.addEventListener('mouseenter', function () { paused = true; });
    fig.addEventListener('mouseleave', function () { paused = false; });
    fig.addEventListener('focusin', function () { paused = true; });
    fig.addEventListener('focusout', function () { paused = false; });
    if (reduceMotion) return;
    setTimeout(function () {
      setInterval(function () {
        if (paused || document.hidden || (dialog && dialog.open)) return;
        slides[k].classList.remove('active');
        k = (k + 1) % slides.length;
        slides[k].classList.add('active');
      }, 5000);
    }, n * 1200); // stagger figures so they do not all change at once
  });


  // ---------- Gallery: one row height for all rows, chosen to crop as little as possible ----------
  // All rows share the same height. Full rows stretch sideways to fill the width, which crops
  // thumbnails a little at top and bottom. This picks the common height (within a sensible range)
  // at which the full rows need the least stretching, so the crop stays small.
  var gallery = document.querySelector('.gallery');
  function layoutGallery() {
    if (!gallery) return;
    var figs = Array.prototype.slice.call(gallery.querySelectorAll('.g-item'));
    if (!figs.length) return;
    var ars = figs.map(function (f) { return parseFloat(getComputedStyle(f).getPropertyValue('--ar')) || 1.6; });
    var W = gallery.clientWidth;
    var gap = parseFloat(getComputedStyle(gallery).columnGap) || 0;
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var minH = (W < 600 ? 7 : 11) * rem, maxH = (W < 600 ? 14 : 24) * rem;
    var best = null;
    for (var H = minH; H <= maxH; H += 2) {
      var worst = 0, rowW = 0, n = 0, fullRows = 0;
      for (var i = 0; i < ars.length; i++) {
        var w = ars[i] * H;
        if (n && rowW + gap + w > W) {           // close the current (full) row
          var stretch = (W - gap * (n - 1)) / (rowW - gap * (n - 1));
          worst = Math.max(worst, stretch); fullRows++;
          rowW = 0; n = 0;
        }
        rowW += (n ? gap : 0) + w; n++;
      }
      if (!fullRows) continue;                   // everything in one unstretched row: not useful
      if (!best || worst < best.worst - 0.001) best = { H: H, worst: worst };
    }
    gallery.style.setProperty('--row-h', (best ? best.H : 15 * rem) + 'px');
  }
  if (gallery) {
    var gt;
    window.addEventListener('resize', function () { clearTimeout(gt); gt = setTimeout(layoutGallery, 120); });
    layoutGallery();
  }
})();
