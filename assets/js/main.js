(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var header = document.getElementById('header');
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('menuToggle');

  /* Header background on scroll */
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  toggle.addEventListener('click', function () {
    setMenu(!nav.classList.contains('is-open'));
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  /* Active link while scrolling */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
  var sections = links
    .map(function (l) { return document.querySelector(l.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (l) {
          l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });

    /* Reveal on scroll */
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 70 + 'ms';
      revealer.observe(el);
    });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  }


  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Showcase (tabs + autoplay) ---------- */
  var showcase = document.getElementById('showcase');
  if (showcase) {
    var tabs = Array.prototype.slice.call(showcase.querySelectorAll('.sc-tab'));
    var panels = Array.prototype.slice.call(showcase.querySelectorAll('.sc-panel'));
    var DURATION = 7000;
    var current = 0;
    var timer = null;
    var hovering = false;
    var focused = false;
    var inView = false;
    var remaining = DURATION;
    var startedAt = 0;

    showcase.style.setProperty('--sc-dur', DURATION + 'ms');
    if (reduceMotion) showcase.classList.add('is-static');

    function select(i, focus) {
      current = (i + tabs.length) % tabs.length;
      tabs.forEach(function (t, k) {
        var on = k === current;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        // restart the progress bar animation
        var bar = t.querySelector('.sc-tab__bar span');
        if (on && bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
      });
      panels.forEach(function (p, k) { p.classList.toggle('is-active', k === current); });
      if (focus) tabs[current].focus();
      // keep the active tab visible inside the (scrollable) tab list
      var strip = tabs[current].parentNode;
      var tr = tabs[current].getBoundingClientRect();
      var sr = strip.getBoundingClientRect();
      var behavior = reduceMotion ? 'auto' : 'smooth';
      if (strip.scrollWidth > strip.clientWidth + 1 && (tr.left < sr.left || tr.right > sr.right)) {
        strip.scrollTo({ left: strip.scrollLeft + tr.left - sr.left - 20, behavior: behavior });
      }
      if (strip.scrollHeight > strip.clientHeight + 1 && (tr.top < sr.top || tr.bottom > sr.bottom)) {
        strip.scrollTo({ top: strip.scrollTop + tr.top - sr.top - 40, behavior: behavior });
      }
      remaining = DURATION;
      schedule();
    }

    function stop() { clearTimeout(timer); timer = null; }
    function schedule() {
      stop();
      if (reduceMotion || hovering || focused || !inView) return;
      startedAt = Date.now();
      timer = setTimeout(function () { select(current + 1); }, remaining);
    }
    function pause() {
      if (timer) remaining = Math.max(0, remaining - (Date.now() - startedAt));
      stop();
      showcase.classList.add('is-paused');
    }
    function resume() {
      if (hovering || focused) return;
      showcase.classList.remove('is-paused');
      schedule();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); select(current + 1, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); select(current - 1, true); }
        if (e.key === 'Home') { e.preventDefault(); select(0, true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
    // Pause only while a mouse rests on the open project (not the tab list),
    // or while keyboard focus is inside. Clicks and taps never freeze it.
    var stage = showcase.querySelector('.sc-stage');
    stage.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') { hovering = true; pause(); }
    });
    stage.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') { hovering = false; resume(); }
    });
    showcase.addEventListener('focusin', function (e) {
      if (e.target.matches(':focus-visible')) { focused = true; pause(); }
    });
    showcase.addEventListener('focusout', function (e) {
      if (focused && !showcase.contains(e.relatedTarget)) { focused = false; resume(); }
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) resume(); else pause();
      }, { threshold: 0.35 }).observe(showcase);
    } else {
      inView = true;
      schedule();
    }
  }

  /* ---------- Spotlight that follows the cursor ---------- */
  document.querySelectorAll('.glow-card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Count-up stats ---------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    var countObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        var to = parseInt(el.getAttribute('data-count'), 10);
        var t0 = performance.now();
        var dur = 1400;
        (function tick(now) {
          var p = Math.min(1, (now - t0) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(to * eased);
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
        countObs.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { c.textContent = '0'; countObs.observe(c); });
  }

  /* Footer year */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
