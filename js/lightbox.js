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

  // ---------- Companion photos: one common height ----------
  // When companion photos sit in the right margin (wide screens), all of them get the
  // height of the shortest entry (its text plus the gap below it), so no photo makes its entry taller and all
  // photos are the same size. Their width follows a 4:3 frame.
  var wide = window.matchMedia('(min-width: 86rem)');
  function sizeFigures() {
    var root = document.documentElement;
    var projects = document.querySelectorAll('.project');
    if (!projects.length || !wide.matches) { root.style.removeProperty('--fig-h'); return; }
    var min = Infinity;
    // gap below an entry (the space up to the next one); the last entry of a list has none, so take the largest
    var gap = 0;
    Array.prototype.forEach.call(projects, function (p) { gap = Math.max(gap, parseFloat(getComputedStyle(p).marginBottom) || 0); });
    Array.prototype.forEach.call(projects, function (p) {
      var parts = Array.prototype.filter.call(p.children, function (c) { return !c.classList.contains('project-fig'); });
      if (!parts.length) return;
      var top = parts[0].getBoundingClientRect().top;
      var bottom = parts[parts.length - 1].getBoundingClientRect().bottom;
      min = Math.min(min, bottom - top);
    });
    if (min !== Infinity) root.style.setProperty('--fig-h', Math.round(min + gap) + 'px');
  }
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(sizeFigures, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeFigures);
  sizeFigures();
})();
