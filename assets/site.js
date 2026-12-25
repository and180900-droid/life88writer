/* 이시헌 강사 — shared interactions (no dependencies) */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. header state + scroll progress + subtle parallax ---------- */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.progress-bar');
  var parallaxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;

  function onScrollFrame() {
    ticking = false;
    var y = window.pageYOffset || doc.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (bar) {
      var h = doc.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, y / h)) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    if (!reduce && parallaxEls.length) {
      var vh = window.innerHeight;
      parallaxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.06;
        var offset = (r.top + r.height / 2 - vh / 2) * speed * -1;
        var max = parseFloat(el.getAttribute('data-parallax-max')) || 60;
        offset = Math.max(-max, Math.min(max, offset));
        el.style.transform = 'translate3d(0,' + offset.toFixed(1) + 'px,0)';
      });
    }
  }
  function requestScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScrollFrame);
    }
  }
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  onScrollFrame();

  /* ---------- 2. mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var mobileMenu = document.getElementById('mobileMenu');

  function setMenu(open) {
    doc.classList.toggle('menu-open', open);
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    }
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(!doc.classList.contains('menu-open'));
    });
  }
  if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && doc.classList.contains('menu-open')) setMenu(false);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 960 && doc.classList.contains('menu-open')) setMenu(false);
  });

  /* ---------- 3. reveal on scroll (stagger + safety) ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  function showAll() {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }
  if (reduce || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });

    /* safety net: anything already in the first viewport, or still hidden
       after a very long wait, is shown so content never stays invisible. */
    window.setTimeout(function () {
      var vh = window.innerHeight;
      reveals.forEach(function (el) {
        if (el.classList.contains('in')) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) el.classList.add('in');
      });
    }, 1800);
    window.addEventListener('load', function () {
      window.setTimeout(function () {
        reveals.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (!el.classList.contains('in') && r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
        });
      }, 300);
    });
  }

  /* ---------- 4. number count-up ---------- */
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));

  function formatNum(n, dec) {
    return dec > 0
      ? n.toFixed(dec)
      : Math.round(n).toLocaleString('en-US');
  }
  function runCounter(el) {
    if (el.getAttribute('data-done') === '1') return;
    el.setAttribute('data-done', '1');
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduce) {
      el.textContent = prefix + formatNum(target, dec) + suffix;
      return;
    }
    var dur = 1500;
    var start = null;
    function tick(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + formatNum(target * eased, dec) + suffix;
      if (p < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = prefix + formatNum(target, dec) + suffix;
      }
    }
    window.requestAnimationFrame(tick);
  }
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.45 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- 5. programs page: tabs + accordions + deep links ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab[data-filter]'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.prog[data-cat]'));
  var progCount = document.getElementById('progCount');
  var FILTER_KEYS = { ai: 'ai', content: 'content', motivation: 'motivation', all: 'all' };

  function applyFilter(filter) {
    filter = FILTER_KEYS[filter] ? filter : 'all';
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-filter') === filter;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var shown = 0;
    cards.forEach(function (c) {
      var cats = (c.getAttribute('data-cat') || '').split(/\s+/);
      var ok = filter === 'all' || cats.indexOf(filter) !== -1;
      c.hidden = !ok;
      if (ok) shown += 1;
    });
    if (progCount) progCount.textContent = String(shown);
  }

  if (tabs.length && cards.length) {
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var f = t.getAttribute('data-filter');
        applyFilter(f);
        try {
          var url = location.pathname + location.search + (f === 'all' ? '' : '#' + f);
          history.replaceState(null, '', url);
        } catch (err) { /* file protocol: ignore */ }
      });
    });

    var hashApplied = false;
    function handleHash(first) {
      var h = (location.hash || '').replace('#', '');
      /* deep link from index program cards: programs.html#prog-3 */
      if (/^prog-\d+$/.test(h)) {
        var card = document.getElementById(h);
        if (!card) return;
        applyFilter('all');
        card.classList.add('open');
        var pbtn = card.querySelector('.prog-head');
        if (pbtn) pbtn.setAttribute('aria-expanded', 'true');
        var plabel = card.querySelector('.pm-text');
        if (plabel) plabel.textContent = '접기';
        window.setTimeout(function () {
          card.scrollIntoView({ behavior: first ? 'auto' : (reduce ? 'auto' : 'smooth'), block: 'start' });
        }, first ? 80 : 0);
        hashApplied = true;
        void hashApplied;
        return;
      }
      if (!FILTER_KEYS[h]) return;
      applyFilter(h);
      var sec = document.getElementById('programs');
      if (sec) {
        window.setTimeout(function () {
          sec.scrollIntoView({ behavior: first ? 'auto' : (reduce ? 'auto' : 'smooth'), block: 'start' });
        }, first ? 80 : 0);
      }
      hashApplied = true;
      void hashApplied;
    }
    handleHash(true);
    window.addEventListener('hashchange', function () { handleHash(false); });
  }

  /* accordions: program cards */
  document.querySelectorAll('.prog .prog-head').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.prog');
      if (!card) return;
      var open = card.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var label = btn.querySelector('.pm-text');
      if (label) label.textContent = open ? '접기' : '자세히 보기';
    });
  });

  /* accordions: faq */
  document.querySelectorAll('.faq .faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq');
      if (!item) return;
      var open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  /* one-click email copy + toast */
  function showCopyToast(msg) {
    var old = document.getElementById('copyToastMsg');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'copyToastMsg';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:9999;background:#121411;color:#d7ff69;border:1px solid rgba(215,255,105,.55);padding:12px 22px;border-radius:999px;font-size:14px;font-weight:700;box-shadow:0 12px 32px rgba(0,0,0,.45);transition:opacity .25s ease';
    document.body.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 260); }, 2000);
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        ta.remove();
        resolve();
      } catch (e) { reject(e); }
    });
  }
  document.querySelectorAll('[data-copy-email]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      var email = el.getAttribute('data-copy-email') || '';
      if (!email) return;
      copyText(email).then(function () {
        var badge = el.querySelector('.copy-badge');
        if (badge) {
          badge.textContent = '복사됨 ✓';
          badge.style.background = '#d7ff69';
          badge.style.color = '#121411';
          setTimeout(function () {
            badge.textContent = '복사';
            badge.style.background = 'rgba(215,255,105,.12)';
            badge.style.color = '#d7ff69';
          }, 2000);
        }
        showCopyToast('이메일 주소가 복사되었어요: ' + email);
      }).catch(function () {
        showCopyToast('복사할 주소: ' + email);
      });
    });
  });
})();
