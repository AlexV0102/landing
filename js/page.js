/* ==========================================================================
   Landing page only: shop-window crossfade, the live "brief" prompt,
   copy buttons, tick band and section entrances. Shared behaviour (forms,
   UTM, consent, pixel) lives in main.js.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Entrance styles only switch on once this script runs, so content never stays hidden without it.
  if (!reduce) document.documentElement.classList.add('motion');
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------ */
  /* Example businesses for the live brief */

  var BUSINESSES = {
    bakery:  { name: 'a small bakery',          goal: 'see today’s bread and opening hours, and find us on a map' },
    florist: { name: 'a flower shop',           goal: 'order a bouquet for the weekend, see prices and opening hours' },
    bikes:   { name: 'a bike repair workshop',  goal: 'book a repair, see what it costs and find the workshop' },
    books:   { name: 'a second-hand bookshop',  goal: 'see what’s new on the shelves, our hours and how to reach us' },
    own:     { name: '',                        goal: 'see what I offer, my prices and how to contact me' }
  };

  /* ------------------------------------------------------------------ */
  /* Hero: shop windows crossfade (signature move) */

  var win = $('[data-window]');
  if (win) {
    var shots = $$('img', win);
    var caption = $('[data-window-caption]', win);
    var current = 0;
    var timer = null;

    var show = function (i) {
      shots[current].classList.remove('is-on', 'drift');
      current = i;
      var img = shots[current];
      img.classList.add('is-on');
      if (!reduce) { void img.offsetWidth; img.classList.add('drift'); }
      if (caption) caption.textContent = img.getAttribute('data-caption') || '';
    };

    var start = function () {
      if (reduce || timer || shots.length < 2) return;
      timer = window.setInterval(function () { show((current + 1) % shots.length); }, 6000);
    };
    var stop = function () { window.clearInterval(timer); timer = null; };

    if (!reduce) shots[0].classList.add('drift');
    // The other windows load only after the page has, so they never compete with the first one.
    var loadRest = function () {
      shots.forEach(function (img) {
        var srcset = img.getAttribute('data-srcset');
        var src = img.getAttribute('data-src');
        if (srcset) { img.srcset = srcset; img.removeAttribute('data-srcset'); }
        if (src) { img.src = src; img.removeAttribute('data-src'); }
      });
      window.setTimeout(start, 4000);
    };
    if (document.readyState === 'complete') loadRest();
    else window.addEventListener('load', loadRest);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  }

  /* ------------------------------------------------------------------ */
  /* The live brief: pick or type a business, the prompt fills in */

  var chips = $$('.chip[data-biz]');
  var own = $('#own-biz');
  var nameEl = $('[data-biz-name]');
  var goalEl = $('[data-biz-goal]');
  var bgShots = $$('[data-prompts-bg] img');

  function setBackground(key) {
    bgShots.forEach(function (img) {
      img.classList.toggle('is-on', img.getAttribute('data-biz') === key);
    });
  }

  function choose(key) {
    var biz = BUSINESSES[key];
    if (!biz || !nameEl) return;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-biz') === key)); });
    nameEl.textContent = biz.name;
    goalEl.textContent = biz.goal;
    setBackground(key);
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      if (own) own.value = '';
      choose(chip.getAttribute('data-biz'));
    });
  });

  if (own) {
    own.addEventListener('input', function () {
      var text = own.value.trim();
      if (!text) { choose('florist'); return; }
      chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      nameEl.textContent = /^(a|an|the|my)\s/i.test(text) ? text : 'a ' + text;
      goalEl.textContent = BUSINESSES.own.goal;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Copy buttons */

  $$('[data-copy]').forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var slip = btn.closest('.slip');
      var text = $$('[data-slip-text] p', slip).map(function (p) { return p.textContent.trim(); }).join('\n\n');
      var done = function (ok) {
        btn.textContent = ok ? 'Copied' : 'Select the text to copy';
        window.setTimeout(function () { btn.textContent = label; }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  });

  /* ------------------------------------------------------------------ */
  /* Tick band + entrances */

  var ticks = $('[data-ticks]');
  if (ticks) window.requestAnimationFrame(function () { ticks.classList.add('is-ticked'); });

  var reveals = $$('[data-reveal]');
  if (!document.documentElement.classList.contains('motion') || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
  reveals.forEach(function (el) { io.observe(el); });
})();
