// KalimeroTR — site etkileşimleri
(function () {
  'use strict';

  var header = document.getElementById('header');
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');
  var toTop = document.getElementById('toTop');
  var toast = document.getElementById('toast');
  var toastTimer = null;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Yıl ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Toast ---------- */
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 2400);
  }

  /* ---------- Kopyalama ---------- */
  function copyText(text, okMessage) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMessage);
      }).catch(function () { legacyCopy(text, okMessage); });
    } else {
      legacyCopy(text, okMessage);
    }
  }
  function legacyCopy(text, okMessage) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(okMessage); }
    catch (e) { showToast('Kopyalanamadı, adresi elle seçebilirsin.'); }
    document.body.removeChild(ta);
  }

  var copyMail = document.getElementById('copyMail');
  if (copyMail) {
    copyMail.addEventListener('click', function () {
      copyText(copyMail.getAttribute('data-mail'), 'E-posta adresi kopyalandı');
    });
  }

  /* ---------- Header + yukarı çık ---------- */
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 12);
    if (toTop) toTop.hidden = y < 600;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Mobil menü ---------- */
  function closeMenu() {
    if (!nav || !burger) return;
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Menüyü aç');
  }
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 860) closeMenu();
    });
  }

  /* ---------- Aktif menü bağlantısı ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute('href');
      return id && id.length > 1 ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navLinks.forEach(function (link) {
          link.classList.toggle('is-active', link.getAttribute('href') === id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------- Filtreler (tür + kategori birlikte) ---------- */
  var typeChips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-type]'));
  var catChips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-cat]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('#videoCarousel .vcard'));
  var emptyState = document.getElementById('emptyState');
  var state = { type: 'all', cat: 'all' };

  function applyFilter() {
    var shown = 0;
    cards.forEach(function (card) {
      var typeOk = state.type === 'all' || card.getAttribute('data-type') === state.type;
      var catOk = state.cat === 'all' || card.getAttribute('data-cat') === state.cat;
      var match = typeOk && catOk;
      card.classList.toggle('is-hidden', !match);
      if (match) shown++;
    });
    if (emptyState) emptyState.hidden = shown !== 0;

    typeChips.forEach(function (chip) {
      var active = chip.getAttribute('data-type') === state.type;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    catChips.forEach(function (chip) {
      var active = chip.getAttribute('data-cat') === state.cat;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (videoCarousel) videoCarousel.scrollTo({ left: 0, behavior: 'auto' });
    updateVideoArrows();
  }

  typeChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.type = chip.getAttribute('data-type');
      applyFilter();
    });
  });
  catChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.cat = chip.getAttribute('data-cat');
      applyFilter();
    });
  });

  /* Sayaçları kartlardan hesapla */
  function setCount(chip, n) {
    var el = chip.querySelector('.chip__count');
    if (el) el.textContent = String(n);
  }
  typeChips.forEach(function (chip) {
    var key = chip.getAttribute('data-type');
    setCount(chip, cards.filter(function (c) {
      return key === 'all' || c.getAttribute('data-type') === key;
    }).length);
  });
  catChips.forEach(function (chip) {
    var key = chip.getAttribute('data-cat');
    setCount(chip, cards.filter(function (c) {
      return key === 'all' || c.getAttribute('data-cat') === key;
    }).length);
  });

  /* ---------- Video paneli: aç / kapat ---------- */
  var videoPanel = document.getElementById('videoPanel');
  var videoToggle = document.getElementById('videoToggle');
  var videoToggleText = document.getElementById('videoToggleText');

  function setPanel(open) {
    if (!videoPanel || !videoToggle) return;
    videoPanel.hidden = !open;
    videoToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (videoToggleText) videoToggleText.textContent = open ? 'Videoları gizle' : 'Videoları göster (' + cards.length + ')';
    var prev = document.getElementById('videoPrev');
    var next = document.getElementById('videoNext');
    if (prev) prev.disabled = !open;
    if (next) next.disabled = !open;
    if (open) {
      requestAnimationFrame(updateVideoArrows);
      setTimeout(updateVideoArrows, 120);
    }
  }
  if (videoToggle) {
    videoToggle.addEventListener('click', function () {
      setPanel(videoPanel.hidden);
    });
  }

  /* ---------- Yatay şeritler ---------- */
  var videoCarousel = document.getElementById('videoCarousel');

  function bindCarousel(el, prev, next) {
    if (!el || !prev || !next) return;

    function step() {
      var card = el.querySelector('.vcard, .short');
      return card ? card.getBoundingClientRect().width + 12 : 280;
    }
    function update() {
      var max = el.scrollWidth - el.clientWidth - 4;
      prev.disabled = el.scrollLeft <= 4;
      next.disabled = el.scrollLeft >= max || max <= 0;
    }
    prev.addEventListener('click', function () {
      el.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    next.addEventListener('click', function () {
      el.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); el.scrollBy({ left: step(), behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); el.scrollBy({ left: -step(), behavior: 'smooth' }); }
    });
    el._update = update;
    update();
  }

  function updateVideoArrows() {
    if (videoCarousel && videoCarousel._update) videoCarousel._update();
  }

  bindCarousel(videoCarousel, document.getElementById('videoPrev'), document.getElementById('videoNext'));
  bindCarousel(document.getElementById('shortCarousel'), document.getElementById('shortPrev'), document.getElementById('shortNext'));
  setPanel(false);

  /* ---------- Kategori kartları: filtreyi uygula ve şeridi aç ---------- */
  Array.prototype.slice.call(document.querySelectorAll('[data-jump-type]')).forEach(function (card) {
    card.addEventListener('click', function (e) {
      e.preventDefault();
      state.type = card.getAttribute('data-jump-type') || 'all';
      state.cat = card.getAttribute('data-jump-cat') || 'all';
      setPanel(true);
      applyFilter();
      var target = document.getElementById('videolar');
      if (target) {
        var top = target.getBoundingClientRect().top + window.scrollY - 64;
        window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    });
  });

  /* ---------- Video modalı ---------- */
  var modal = document.getElementById('modal');
  var modalPlayer = document.getElementById('modalPlayer');
  var modalTitle = document.getElementById('modalTitle');
  var modalLink = document.getElementById('modalLink');
  var modalShare = document.getElementById('modalShare');
  var lastFocus = null;
  var currentId = null;

  function openModal(id, title) {
    if (!modal || !modalPlayer) return;
    lastFocus = document.activeElement;
    currentId = id;
    var label = title || 'Video';
    if (modalTitle) modalTitle.textContent = label;
    if (modalLink) modalLink.href = 'https://www.youtube.com/watch?v=' + id;
    modalPlayer.innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + id +
      '?autoplay=1&rel=0&modestbranding=1" title="' + label.replace(/"/g, '&quot;') +
      '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var closeBtn = modal.querySelector('.modal__close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (modalPlayer) modalPlayer.innerHTML = '';
    document.body.style.overflow = '';
    currentId = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-video]');
    if (trigger) {
      if (trigger.tagName === 'A') e.preventDefault();
      openModal(trigger.getAttribute('data-video'), trigger.getAttribute('data-title'));
      return;
    }
    if (e.target.closest('[data-close]')) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Tab' && modal && !modal.hidden) {
      var focusables = modal.querySelectorAll('button, a[href], iframe');
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });

  if (modalShare) {
    modalShare.addEventListener('click', function () {
      if (!currentId) return;
      copyText('https://www.youtube.com/watch?v=' + currentId, 'Video bağlantısı kopyalandı');
    });
  }

  /* ---------- Canlı kanal sayıları ---------- */
  var channelId = document.body.getAttribute('data-channel-id');

  function formatCompact(n) {
    if (n >= 1000000) return '≈' + (n / 1000000).toFixed(1).replace('.', ',') + ' M';
    if (n >= 1000) return '≈' + (n / 1000).toFixed(1).replace('.', ',') + ' B';
    return String(n);
  }

  function animateNumber(el, to) {
    if (!el) return;
    var from = parseInt((el.textContent || '').replace(/[^\d]/g, ''), 10);
    if (isNaN(from) || from === to || reduceMotion) {
      el.textContent = String(to);
      return;
    }
    var start = performance.now();
    var dur = 700;
    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(from + (to - from) * eased));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function applyStats(data) {
    var map = {};
    (data.counts || []).forEach(function (c) {
      if (c && c.value) map[c.value] = Number(c.count) || 0;
    });
    var subs = map.subscribers || map.apisubscribers;
    if (subs) {
      animateNumber(document.getElementById('subCount'), subs);
      animateNumber(document.getElementById('statSubs'), subs);
      var fact = document.getElementById('factSubs');
      if (fact) fact.textContent = String(subs);
      var pill = document.getElementById('subPill');
      if (pill) pill.classList.add('is-live');
    }
    if (map.views) {
      var sv = document.getElementById('statViews');
      if (sv) sv.textContent = formatCompact(map.views);
    }
    if (map.videos) {
      var vid = document.getElementById('statVideos');
      if (vid) vid.textContent = String(map.videos);
    }
  }

  function loadStats() {
    if (!channelId || !window.fetch) return;
    var url = 'https://mixerno.space/api/youtube-channel-counter/user/' + encodeURIComponent(channelId);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
    fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        clearTimeout(timer);
        if (data && data.counts) applyStats(data);
      })
      .catch(function () { clearTimeout(timer); });
  }
  loadStats();

  /* ---------- Görünür olunca belir ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealables = document.querySelectorAll('.vcard, .short, .point, .dock-card');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    revealables.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 6, 5) * 60 + 'ms';
      io.observe(el);
    });
  }
})();
