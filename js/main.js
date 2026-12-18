/* ==========================================================================
   Landing behaviour: UTM pass-through, placeholder form, cookie consent,
   Meta Pixel (loaded ONLY after consent). No dependencies.
   ========================================================================== */

/* >>> PASTE YOUR META PIXEL ID HERE (digits only, e.g. '123456789012345') <<< */
var PIXEL_ID = 'PIXEL_ID';

(function () {
  'use strict';

  var CONSENT_KEY = 'cookie-consent';          // 'granted' | 'denied'
  var UTM_KEY = 'utm-params';
  var UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  var THANKS_URL = 'thanks.html';

  /* ------------------------------------------------------------------ */
  /* Small storage helpers (private mode / blocked storage must not break the page) */

  function read(store, key) {
    try { return window[store].getItem(key); } catch (e) { return null; }
  }
  function write(store, key, value) {
    try { window[store].setItem(key, value); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ */
  /* UTM parameters → hidden fields
     Values from the URL win; they are kept for the session so they survive
     in-page navigation. Works for the placeholder form and for Kit /
     MailerLite embeds (fields named utm_source or fields[utm_source]). */

  function getUtm() {
    var saved = {};
    try { saved = JSON.parse(read('sessionStorage', UTM_KEY) || '{}') || {}; } catch (e) { saved = {}; }
    var params = new URLSearchParams(window.location.search);
    var found = false;
    UTM_FIELDS.forEach(function (k) {
      var v = params.get(k);
      if (v) { saved[k] = v.slice(0, 200); found = true; }
    });
    if (found) write('sessionStorage', UTM_KEY, JSON.stringify(saved));
    return saved;
  }

  var utm = getUtm();

  function fillUtm(form) {
    UTM_FIELDS.forEach(function (k) {
      var inputs = form.querySelectorAll('input[name="' + k + '"], input[name$="[' + k + ']"]');
      if (!inputs.length) {
        var hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = k;
        form.appendChild(hidden);
        inputs = [hidden];
      }
      Array.prototype.forEach.call(inputs, function (input) {
        if (utm[k]) input.value = utm[k];
      });
    });
  }

  function fillAllForms() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-signup] form, form[data-signup]'), fillUtm);
  }

  fillAllForms();
  // Embeds often render their form a moment later; fill again on submit (capture phase runs first).
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.closest && e.target.closest('[data-signup]')) fillUtm(e.target);
  }, true);

  /* ------------------------------------------------------------------ */
  /* Gumroad links: pass the ad's UTM parameters on, and count a checklist
     click as a Lead (only if the visitor accepted the cookie). */

  var GUMROAD_PRICES = { guide: 20, video: 49 };

  Array.prototype.forEach.call(document.querySelectorAll('a[data-gumroad]'), function (a) {
    var href = a.getAttribute('href') || '';
    if (/^https?:/.test(href)) {
      try {
        var u = new URL(href);
        UTM_FIELDS.forEach(function (k) { if (utm[k]) u.searchParams.set(k, utm[k]); });
        a.setAttribute('href', u.toString());
      } catch (e) { /* leave link as is */ }
    }
    a.addEventListener('click', function () {
      if (window.fbq) {
        if (a.getAttribute('data-gumroad') === 'checklist') window.fbq('track', 'Lead');
        else window.fbq('track', 'InitiateCheckout', { value: GUMROAD_PRICES[a.getAttribute('data-gumroad')] || 20, currency: 'EUR' });
      }
    });
  });

  /* ------------------------------------------------------------------ */
  /* Placeholder form (used until the Kit / MailerLite embed is pasted) */

  Array.prototype.forEach.call(document.querySelectorAll('form[data-placeholder-form]'), function (form) {
    var input = form.querySelector('input[type="email"]');
    var error = form.querySelector('.form-error');

    function clearError() {
      input.removeAttribute('aria-invalid');
      if (error) { error.hidden = true; error.textContent = ''; }
    }

    input.addEventListener('input', clearError);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      input.value = input.value.trim();
      if (!input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        if (error) {
          error.textContent = input.value ? 'That email doesn’t look quite right. Could you check it?' : 'Please enter your email.';
          error.hidden = false;
        }
        input.focus();
        return;
      }
      // No backend yet: just go to the thank-you page. The email is NOT put in the URL.
      window.location.href = THANKS_URL;
    });
  });

  /* ------------------------------------------------------------------ */
  /* Meta Pixel — injected only after the visitor clicks Accept */

  function pixelConfigured() {
    return /^\d{6,20}$/.test(String(PIXEL_ID));
  }

  function loadPixel() {
    if (window.fbq) return;
    if (!pixelConfigured()) {
      if (window.console) console.info('[pixel] Consent given, but PIXEL_ID is not set in js/main.js. Nothing loaded.');
      return;
    }
    /* Official Meta Pixel base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');

    if (document.body.getAttribute('data-page') === 'thanks') {
      // Fire Lead once per browser session, so a page refresh doesn't count twice.
      if (!read('sessionStorage', 'lead-tracked')) {
        window.fbq('track', 'Lead');
        write('sessionStorage', 'lead-tracked', '1');
      }
    }
  }

  function clearMetaCookies() {
    ['_fbp', '_fbc'].forEach(function (name) {
      var host = window.location.hostname;
      var domains = ['', host, '.' + host, '.' + host.split('.').slice(-2).join('.')];
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Cookie banner */

  var banner = null;

  function hideBanner() {
    if (banner) { banner.remove(); banner = null; }
    document.body.classList.remove('has-banner');
  }

  function setConsent(value) {
    var previous = read('localStorage', CONSENT_KEY);
    write('localStorage', CONSENT_KEY, value);
    hideBanner();
    if (value === 'granted') {
      loadPixel();
    } else if (previous === 'granted') {
      // Withdrawing consent: drop Meta cookies and reload so the pixel is gone.
      clearMetaCookies();
      window.location.reload();
    }
  }

  function showBanner() {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'cookie';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.innerHTML =
      '<p>We use one cookie to measure our ads. <a href="https://docs.google.com/document/d/1b2cAqv3U0PrllVGeZiZeMH0rC1PuuyqyT3fQ7U5oDgs/preview" target="_blank" rel="noopener">Details</a></p>' +
      '<div class="cookie__actions">' +
      '<button type="button" class="btn btn--quiet" data-consent="denied">Decline</button>' +
      '<button type="button" class="btn" data-consent="granted">Accept</button>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-consent]');
      if (btn) setConsent(btn.getAttribute('data-consent'));
    });
    document.body.appendChild(banner);
    document.body.classList.add('has-banner');
  }

  var consent = read('localStorage', CONSENT_KEY);
  if (consent === 'granted') loadPixel();
  else if (consent !== 'denied') showBanner();

  // "Cookie settings" link in the footer re-opens the banner.
  Array.prototype.forEach.call(document.querySelectorAll('[data-cookie-settings]'), function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      showBanner();
      var first = banner && banner.querySelector('button');
      if (first) first.focus();
    });
  });
})();
