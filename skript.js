(function () {
  'use strict';

  /* ── KONFIGURATION ──────────────────────────────────────────────
     FORM_ENDPOINT: URL des Formular-Backends (z. B. eigenes PHP-Skript
     beim Hoster oder ein Formular-Dienst). Leer = es wird nichts
     übertragen; der Besucher sendet die vorbereitete Anfrage per E-Mail. */
  var FORM_ENDPOINT = '';
  var CONTACT_EMAIL = 'info@glanzklar-hamburg.de';

  /* Tracking-Vorbereitung: sendet nichts. Erst nach Einwilligung (Consent)
     window.gkTrack = function (name) { … } setzen. */
  function track(name) { if (typeof window.gkTrack === 'function') window.gkTrack(name); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-track]');
    if (t) track(t.getAttribute('data-track'));
  });

  var $ = function (id) { return document.getElementById(id); };

  /* ── Mobile-Menü ── */
  var header = document.querySelector('header');
  var toggle = document.querySelector('.nav-toggle');
  function setMenu(open) {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  }
  toggle.addEventListener('click', function () { setMenu(!header.classList.contains('nav-open')); });
  $('hauptnav').addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  /* ── FAQ ── */
  document.querySelectorAll('.faq-q').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.closest('.faq-item').classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });

  /* Ab hier nur Startseite (Formular) */
  if (!$('anfrage-form')) return;

  /* ── Leistung aus Karte ins Formular übernehmen ── */
  document.querySelectorAll('[data-service]').forEach(function (a) {
    a.addEventListener('click', function () {
      $('f-service').value = a.getAttribute('data-service');
      track('cta_service');
    });
  });

  /* Vorauswahl von den Unterseiten: ./?leistung=buero#kontakt */
  var pre = { buero: 'Büroreinigung', praxis: 'Praxisreinigung' }[new URLSearchParams(location.search).get('leistung')];
  if (pre) $('f-service').value = pre;

  /* ── Formular ── */
  var form = $('anfrage-form');
  var started = false;
  form.addEventListener('input', function () { if (!started) { started = true; track('form_start'); } });

  function setError(field, errId, msg) {
    $(errId).textContent = msg || '';
    if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
    return !msg;
  }
  function validate() {
    var name = $('f-name'), email = $('f-email'), service = $('f-service'), privacy = $('f-privacy');
    var ok = [
      setError(name, 'e-name', name.value.trim() ? '' : 'Bitte geben Sie Ihren Namen an.'),
      setError(email, 'e-email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim()) ? '' : 'Bitte geben Sie eine gültige E-Mail-Adresse an.'),
      setError(service, 'e-service', service.value ? '' : 'Bitte wählen Sie eine Leistung.'),
      setError(privacy, 'e-privacy', privacy.checked ? '' : 'Bitte bestätigen Sie die Datenschutzhinweise.')
    ];
    var first = form.querySelector('[aria-invalid="true"]');
    if (first) first.focus();
    return ok.every(Boolean);
  }
  ['f-name', 'f-email', 'f-service', 'f-privacy'].forEach(function (id) {
    $(id).addEventListener('change', function () {
      if (form.querySelector('[aria-invalid="true"]')) validate();
    });
  });

  function show(id) {
    form.hidden = true; form.style.display = 'none';
    var el = $(id); el.hidden = false; el.focus();
  }
  function summary() {
    var v = function (id) { return $(id).value.trim(); };
    var rows = [
      ['Name', v('f-name')], ['E-Mail', v('f-email')], ['Telefon', v('f-phone')],
      ['Leistung', v('f-service')], ['Räume', v('f-message')]
    ];
    return 'Guten Tag,\n\nich möchte ein Angebot anfragen:\n\n' +
      rows.filter(function (r) { return r[1]; }).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') +
      '\n\nViele Grüße\n' + v('f-name');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) return;
    if ($('f-website').value) return; /* Spam-Schutz (Honeypot) */

    if (!FORM_ENDPOINT) {
      var text = summary();
      $('fallback-text').value = text;
      $('fallback-mailto').href = 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent('Anfrage ' + $('f-service').value) +
        '&body=' + encodeURIComponent(text);
      show('form-fallback');
      return;
    }

    var btn = form.querySelector('.form-submit');
    btn.disabled = true; btn.textContent = 'Wird gesendet …';
    fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); show('form-success'); track('form_success'); })
      .catch(function () { show('form-error'); });
  });

  $('fallback-copy').addEventListener('click', function () {
    var ta = $('fallback-text'), btn = this;
    var done = function () { btn.textContent = 'Kopiert ✓'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ta.value).then(done).catch(function () { ta.focus(); ta.select(); });
    } else { ta.focus(); ta.select(); }
  });
  $('fallback-mailto').addEventListener('click', function () { track('email_click'); });
})();
