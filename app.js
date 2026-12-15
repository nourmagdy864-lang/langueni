/* ============================================================
   مطبخ لينجويني — interaction layer
   ============================================================ */
(function () {
  'use strict';

  /* ---- brand name in one place ------------------------------ */
  var BRAND = {
    first: 'مطبخ',
    second: 'لينجويني',
    tagline: 'مذاق شهي .. وجودة عالية',
    sign: 'أكل بيتي بطعام زمان'
  };
  var FULL = BRAND.first + ' ' + BRAND.second;

  function paintBrand() {
    document.querySelectorAll('.wm, footer .fm').forEach(function (el) {
      el.innerHTML = '<span class="w1">' + BRAND.first + '</span>' +
                     '<span class="w2">' + BRAND.second + '</span>';
    });
    document.querySelectorAll('[data-b="full"]').forEach(function (el) { el.textContent = FULL; });
    document.querySelectorAll('[data-b="tagline"]').forEach(function (el) { el.textContent = BRAND.tagline; });
    document.querySelectorAll('[data-b="sign"]').forEach(function (el) { el.textContent = BRAND.sign; });
    document.title = FULL + ' — أكل بيتي في الإسكندرية';
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- sticky header + scroll progress ---------------------- */
  var header = document.querySelector('header');
  var prog = document.querySelector('.prog');
  var dock = document.querySelector('.dock');
  var order = document.querySelector('#order');
  var hero = document.querySelector('.hero');
  var orderVisible = false;

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle('stuck', y > 6);

    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (prog) {
      var p = max > 0 ? Math.min(1, y / max) : 0;
      prog.style.transform = 'scaleX(' + p + ')';
      prog.classList.toggle('on', y > 40);
    }

    if (amb) amb.style.setProperty('--ay', (-Math.min(300, y * 0.06)).toFixed(1) + 'px');

    if (dock && hero) {
      var past = y > hero.offsetHeight * 0.72;
      dock.classList.toggle('on', past && !orderVisible);
    }

    parallax();
  }

  /* ---- catering photo drift --------------------------------- */
  var amb = document.querySelector('.ambient');
  var media = document.querySelector('.catering .media img');
  var ticking = false;
  function parallax() {
    if (reduced || !media || ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var r = media.closest('.media').getBoundingClientRect();
      var vh = window.innerHeight || 800;
      if (r.bottom > -80 && r.top < vh + 80) {
        var t = (vh - r.top) / (vh + r.height);   /* 0 → 1 through the viewport */
        media.style.setProperty('--py', ((t - 0.5) * 44).toFixed(1) + 'px');
      }
      ticking = false;
    });
  }

  /* ---- reveal on scroll ------------------------------------- */
  function initReveal() {
    var groups = document.querySelectorAll('.cat');
    groups.forEach(function (cat) {
      cat.querySelectorAll('.it').forEach(function (row, i) {
        row.style.transitionDelay = (i % 6) * 45 + 'ms';
      });
    });

    var targets = document.querySelectorAll('.rv, .seal, .it');
    if (!('IntersectionObserver' in window) || reduced) {
      targets.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---- category rail: scroll-spy ---------------------------- */
  function initRail() {
    var rail = document.querySelector('.rail');
    if (!rail) return;
    var links = Array.prototype.slice.call(rail.querySelectorAll('a'));
    var cats = Array.prototype.slice.call(document.querySelectorAll('.cat, .market'));

    function setActive(id) {
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('on', on);
        if (on) {
          var target = a.offsetLeft - (rail.clientWidth - a.offsetWidth) / 2;
          rail.scrollTo({ left: target, behavior: reduced ? 'auto' : 'smooth' });
        }
      });
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
      }, { rootMargin: '-96px 0px -62% 0px', threshold: 0 });
      cats.forEach(function (c) { if (c.id) io.observe(c); });
    }

    rail.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a) setActive(a.getAttribute('href').slice(1));
    });
  }

  /* ---- dock hides while the real CTA is on screen ----------- */
  function initDock() {
    if (!dock || !order || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        orderVisible = e.isIntersecting;
        if (orderVisible) dock.classList.remove('on');
        else onScroll();
      });
    }, { threshold: 0.22 }).observe(order);
  }

  /* ---- boot ------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    paintBrand();
    initReveal();
    initRail();
    initDock();
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', onScroll);
  });
})();
