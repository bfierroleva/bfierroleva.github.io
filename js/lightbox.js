// Gallery lightbox: opens a photo large, with its caption below the image.
// Without JavaScript, each thumbnail still links to the full image.
(function () {
  var dialog = document.querySelector('.lightbox');
  var links = Array.prototype.slice.call(document.querySelectorAll('.g-link'));
  if (!dialog || !links.length || typeof dialog.showModal !== 'function') return;

  var img = dialog.querySelector('.lb-img');
  var caption = dialog.querySelector('.lb-caption');
  var current = 0;

  function show(i) {
    current = (i + links.length) % links.length;
    var link = links[current];
    var thumb = link.querySelector('img');
    var cap = link.parentNode.querySelector('figcaption');
    img.src = link.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    caption.innerHTML = cap ? cap.innerHTML : '';
  }

  links.forEach(function (link, i) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      show(i);
      dialog.showModal();
    });
  });

  dialog.querySelector('.lb-close').addEventListener('click', function () { dialog.close(); });
  dialog.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
  dialog.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });

  // Click on the dark backdrop (outside the photo and caption) closes the viewer
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });

  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
})();
