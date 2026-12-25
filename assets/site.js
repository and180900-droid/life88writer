/* 이시헌 강사 — deep navy / electric blue theme interactions (no dependencies) */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. header state + scroll progress ---------- */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.progress-bar');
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
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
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
    var dur = 1400;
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

  /* ---------- 5. bento spotlight (pointer position -> css vars) ---------- */
  var spots = Array.prototype.slice.call(document.querySelectorAll('.bcell'));
  spots.forEach(function (cell) {
    cell.addEventListener('pointermove', function (e) {
      var r = cell.getBoundingClientRect();
      cell.style.setProperty('--mx', Math.round(e.clientX - r.left) + 'px');
      cell.style.setProperty('--my', Math.round(e.clientY - r.top) + 'px');
    });
  });

  /* ---------- 6. programs page: tabs + accordions + deep links ---------- */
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

    function openProg(card) {
      card.classList.add('open');
      var pbtn = card.querySelector('.prog-head');
      if (pbtn) pbtn.setAttribute('aria-expanded', 'true');
      var plabel = card.querySelector('.pm-text');
      if (plabel) plabel.textContent = '접기';
    }
    function handleHash(first) {
      var h = (location.hash || '').replace('#', '');
      /* deep link from index program cards: programs.html#prog-3 */
      if (/^prog-\d+$/.test(h)) {
        var card = document.getElementById(h);
        if (!card) return;
        applyFilter('all');
        openProg(card);
        window.setTimeout(function () {
          card.scrollIntoView({ behavior: first ? 'auto' : (reduce ? 'auto' : 'smooth'), block: 'start' });
        }, first ? 80 : 0);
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

  /* ---------- 7. one-click email copy + toast ---------- */
  function showCopyToast(msg) {
    var old = document.getElementById('copyToastMsg');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'copyToastMsg';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:9999;max-width:92vw;background:rgba(8,16,34,.96);color:#7DD3FC;border:1px solid rgba(56,189,248,.6);padding:12px 22px;border-radius:999px;font-size:14px;font-weight:700;box-shadow:0 12px 34px rgba(2,8,23,.6),0 0 24px rgba(59,130,246,.25);transition:opacity .25s ease;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)';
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
          badge.style.background = 'linear-gradient(120deg,#3B82F6,#38BDF8)';
          badge.style.color = '#041225';
          setTimeout(function () {
            badge.textContent = '복사';
            badge.style.background = 'rgba(56,189,248,.12)';
            badge.style.color = '#7DD3FC';
          }, 2000);
        }
        showCopyToast('이메일 주소가 복사되었어요: ' + email);
      }).catch(function () {
        showCopyToast('복사할 주소: ' + email);
      });
    });
  });
})();
