/* maddieandrob.com — menu toggle, section highlighting, photo lightbox */
(function () {
  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Highlight the sub-nav chip for the section on screen
  var chips = Array.prototype.slice.call(document.querySelectorAll('.subnav a[href^="#"]'));
  if (chips.length && 'IntersectionObserver' in window) {
    var byId = {};
    chips.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        chips.forEach(function (a) { a.classList.remove('is-active'); });
        var chip = byId[e.target.id];
        if (chip) {
          chip.classList.add('is-active');
          var bar = chip.parentNode;
          if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  // Lightbox
  var box = document.querySelector('.lightbox');
  if (!box) return;
  var img = box.querySelector('.lightbox__img');
  var cap = box.querySelector('.lightbox__caption');
  var list = [], idx = 0, label = '', lastFocus = null;

  function show(i) {
    idx = (i + list.length) % list.length;
    img.src = list[idx].href;
    img.alt = list[idx].querySelector('img').alt;
    cap.textContent = label + ' · ' + (idx + 1) + ' of ' + list.length;
    // preload neighbours
    [1, -1].forEach(function (d) { var n = list[(idx + d + list.length) % list.length]; if (n) { var p = new Image(); p.src = n.href; } });
  }
  function open(link) {
    var grid = link.closest('.photo-grid');
    list = Array.prototype.slice.call(grid.querySelectorAll('.photo'));
    var section = link.closest('section');
    var h = section && section.querySelector('h2');
    label = h ? h.textContent.trim() : 'Photo';
    lastFocus = link;
    box.hidden = false;
    document.body.classList.add('lightbox-open');
    show(list.indexOf(link));
    box.querySelector('.lightbox__close').focus();
  }
  function close() {
    box.hidden = true;
    img.removeAttribute('src');
    document.body.classList.remove('lightbox-open');
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('.photo');
    if (link && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(link); }
  });
  box.querySelector('.lightbox__close').addEventListener('click', close);
  box.querySelector('.lightbox__nav--prev').addEventListener('click', function () { show(idx - 1); });
  box.querySelector('.lightbox__nav--next').addEventListener('click', function () { show(idx + 1); });
  box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('lightbox__figure')) close(); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });

  // Swipe on phones
  var x0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 45) show(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();
