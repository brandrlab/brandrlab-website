/* Herkunft der Sitzung merken (utm_* oder externe Verweisseite), nur im Tab, ohne Cookie, ohne Weitergabe.
   Damit /termin/ und der Sichtbarkeits-Check die erste Quelle auch nach dem Seitenwechsel kennen. */
(function () {
  try {
    if (sessionStorage.getItem('bl-utm')) return;
    var o = {};
    new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_/.test(k) && v.length < 100) o[k] = v; });
    if (!o.utm_source && document.referrer) {
      var h = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (h && h !== 'brandrlab.de') { o.utm_source = h; o.utm_medium = 'referral'; }
    }
    if (Object.keys(o).length) sessionStorage.setItem('bl-utm', JSON.stringify(o));
  } catch (e) {}
})();

/* Einwilligung für Google Analytics und Meta-Pixel. Ohne Zustimmung wird nichts von Google oder Meta geladen.
   IDs hier eintragen. Sind beide leer, erscheint auf brandrlab.de kein Banner und es passiert nichts. */
(function () {
  var GA_ID = 'G-PCYN62QP67';      // Google Analytics 4, z. B. G-XXXXXXXXXX
  var META_ID = '1881951042835184';    // Meta-Pixel, 15 bis 16 Ziffern

  var vorschau = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (!GA_ID && !META_ID && !vorschau) return;

  var SCHLUESSEL = 'bl-einwilligung', geladen = false, box;

  function lesen() { try { return JSON.parse(localStorage.getItem(SCHLUESSEL)); } catch (e) { return null; } }
  function merken(w) { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(w)); } catch (e) {} }

  /* Persönliche Kennungen aus der Adresse nehmen, bevor ein Dienst sie sieht */
  function adresseSaeubern() {
    var u = new URL(location.href), weg = false;
    ['contact_id', 'email', 'first_name', 'name', 'phone'].forEach(function (k) {
      if (u.searchParams.has(k)) { u.searchParams.delete(k); weg = true; }
    });
    if (weg) history.replaceState(null, '', u.pathname + u.search + u.hash);
  }

  function skript(src) { var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); }

  function laden(w) {
    if (geladen || (!w.statistik && !w.marketing)) return;
    geladen = true;
    adresseSaeubern();
    if (w.statistik && GA_ID) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date());
      gtag('config', GA_ID, { allow_google_signals: false });
      skript('https://www.googletagmanager.com/gtag/js?id=' + GA_ID);
    }
    if (w.marketing && META_ID) {
      var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      f('set', 'autoConfig', false, META_ID);   // keine automatische Auswertung von Knöpfen und Formularen
      f('init', META_ID);
      f('track', 'PageView');
      skript('https://connect.facebook.net/en_US/fbevents.js');
    }
    seitenEreignis();
  }

  function melden(ga, meta, standard) {
    if (window.gtag) gtag('event', ga);
    if (window.fbq) fbq(standard ? 'track' : 'trackCustom', meta);
  }

  /* Bestätigungsseiten zählen als Abschluss */
  function seitenEreignis() {
    var p = location.pathname;
    if (/^\/termin\/?$/.test(p)) melden('termin_geoeffnet', 'TerminGeoeffnet');
    else if (/^\/pilot\/danke/.test(p)) melden('pilot_formular_abgeschickt', 'PilotFormularAbgeschickt');
    else if (/^\/pilot\/bestaetigt/.test(p)) melden('generate_lead', 'Lead', true);
    else if (/^\/selbstcheck\/bestaetigt/.test(p)) melden('check_bestaetigt', 'CompleteRegistration', true);
    else if (/^\/brief\/bestaetigt/.test(p)) melden('newsletter_bestaetigt', 'Subscribe', true);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('a,button') : null;
    if (!t) return;
    var h = t.getAttribute('href') || '';
    if (/\/termin/.test(h)) melden('termin_klick', 'TerminKlick');
    else if (/wa\.me/.test(h)) melden('whatsapp_klick', 'Contact', true);
    else if (/^mailto:/.test(h)) melden('mail_klick', 'Contact', true);
    else if (t.id === 'sc-oeffnen') melden('check_ergebnis_angefordert', 'CheckAngefordert');
    else if (t.id === 'pl-laden') melden('pilot_formular_geoeffnet', 'PilotFormular');
    else if (t.id === 'bb-laden') melden('newsletter_formular_geoeffnet', 'NewsletterFormular');
  }, true);

  function cookiesLoeschen() {
    var domains = ['', location.hostname, '.' + location.hostname.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_fbp|_fbc)/.test(n)) return;
      domains.forEach(function (d) { document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + (d ? ';domain=' + d : ''); });
    });
  }

  /* Meldet Seiten, die auf das Tracking warten (z. B. /termin/), dass Entscheidung und Senden durch sind */
  function fertig() { window.blBereit = true; document.dispatchEvent(new Event('bl-bereit')); }

  function entscheiden(statistik, marketing) {
    var vorher = lesen();
    var w = { statistik: statistik, marketing: marketing, am: new Date().toISOString() };
    merken(w);
    box.remove(); box = null;
    var widerrufen = vorher && ((vorher.statistik && !statistik) || (vorher.marketing && !marketing));
    if (widerrufen) { cookiesLoeschen(); location.reload(); return; }
    if (geladen && vorher && (vorher.statistik !== statistik || vorher.marketing !== marketing)) { location.reload(); return; }
    laden(w);
    fertig();
  }

  function banner(details) {
    if (box) return;
    var w = lesen() || { statistik: false, marketing: false };
    box = document.createElement('div');
    box.className = 'bl-ck';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookie-Einstellungen');
    box.innerHTML =
      '<p><strong>Cookies</strong> Wir nutzen Cookies von Google und Meta für Statistik und Marketing. ' +
      'Du kannst deine Wahl jederzeit ändern. <a href="/datenschutz.html">Datenschutz</a></p>' +
      '<div class="wahl"' + (details ? '' : ' hidden') + '>' +
      '<label><input type="checkbox" checked disabled> Notwendig</label>' +
      '<label><input type="checkbox" id="bl-s"' + (w.statistik ? ' checked' : '') + '> Statistik (Google Analytics)</label>' +
      '<label><input type="checkbox" id="bl-m"' + (w.marketing ? ' checked' : '') + '> Marketing (Meta-Pixel)</label></div>' +
      '<div class="knoepfe"><button type="button" data-a="nein">Nur notwendige</button>' +
      '<button type="button" data-a="ja">Alle akzeptieren</button></div>' +
      '<button type="button" class="mehr" data-a="' + (details ? 'speichern">Auswahl speichern' : 'mehr">Einzeln auswählen') + '</button>';
    box.addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-a');
      if (a === 'nein') entscheiden(false, false);
      else if (a === 'ja') entscheiden(true, true);
      else if (a === 'speichern') entscheiden(box.querySelector('#bl-s').checked, box.querySelector('#bl-m').checked);
      else if (a === 'mehr') { box.querySelector('.wahl').hidden = false; e.target.setAttribute('data-a', 'speichern'); e.target.textContent = 'Auswahl speichern'; }
    });
    document.body.appendChild(box);
  }

  var stil = document.createElement('style');
  stil.textContent =
    '.bl-ck{position:fixed;left:16px;bottom:16px;z-index:50;width:min(440px,calc(100vw - 32px));max-height:80vh;overflow:auto;box-sizing:border-box;padding:22px;border-radius:16px;background:#111110;color:#F0EDE8;border:1px solid #ffffff24;box-shadow:0 18px 50px #0007;font:400 15px/23px "Plus Jakarta Sans",-apple-system,Arial,sans-serif}' +
    '.bl-ck p{margin:0 0 16px}.bl-ck strong{display:block;margin-bottom:4px}.bl-ck a{color:#C8F135}' +
    '.bl-ck .wahl{margin:0 0 16px}.bl-ck .wahl[hidden]{display:none}.bl-ck label{display:block;margin:6px 0}.bl-ck input{accent-color:#C8F135;margin-right:8px}' +
    '.bl-ck .knoepfe{display:flex;gap:10px}.bl-ck .knoepfe button{flex:1;padding:12px 8px;border-radius:999px;border:1px solid #C8F135;background:#C8F135;color:#111110;font:700 14px/1.2 inherit;font-family:inherit;cursor:pointer}' +
    '.bl-ck .mehr{display:block;margin:12px auto 0;background:none;border:0;color:#9A9A95;text-decoration:underline;font:inherit;font-size:13px;cursor:pointer}' +
    '.bl-ck-link{background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline}';
  document.head.appendChild(stil);

  var fuss = document.querySelector('footer .w') || document.querySelector('footer');
  if (fuss) {
    var l = document.createElement('button');
    l.type = 'button'; l.className = 'bl-ck-link'; l.textContent = 'Cookie-Einstellungen';
    l.addEventListener('click', function () { banner(true); });
    fuss.appendChild(l);
  }

  var stand = lesen();
  if (stand) { laden(stand); fertig(); } else banner(false);
})();
