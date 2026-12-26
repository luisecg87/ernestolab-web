(() => {
  'use strict';
  const ID = 'G-DKD3LB554H';
  const KEY = 'ernestolab.analytics.v1';
  const DAY = 864e5;
  const MAX_AGE = 180 * DAY;
  const PROD = location.protocol === 'https:' && ['ernestolab.com', 'www.ernestolab.com'].includes(location.hostname);
  const banner = document.getElementById('el-analytics-banner');
  const settings = document.getElementById('el-analytics-settings');
  const title = document.getElementById('el-analytics-title');
  let choice = null, started = false, focusReturn = false, tag;
  window['ga-disable-' + ID] = true;

  function readChoice() {
    try {
      const item = JSON.parse(localStorage.getItem(KEY));
      if (item && ['accepted','rejected'].includes(item.value) && Number.isFinite(item.at) &&
          item.at <= Date.now() && Date.now() - item.at < MAX_AGE) return item.value;
    } catch (e) {}
    return null;
  }
  function storeChoice(value) {
    try { localStorage.setItem(KEY, JSON.stringify({value, at: Date.now()})); } catch (e) {}
  }
  // Limit URL context to known public routes and referring origin, never user query strings or hashes.
  const canonical = document.querySelector('link[rel="canonical"]');
  const canonicalPath = canonical ? new URL(canonical.href).pathname : '/blog';
  const publicPath = /^\/blog(?:\/[a-z0-9-]+\.html)?$/.test(canonicalPath) ? canonicalPath : '/blog';
  const context = {
    page_location: 'https://www.ernestolab.com' + publicPath,
    page_title: document.title,
    page_referrer: ''
  };
  try {
    const ref = new URL(document.referrer);
    if (['https:','http:'].includes(ref.protocol)) context.page_referrer = ref.origin + '/';
  } catch (e) {}

  function start() {
    if (!PROD || started || choice !== 'accepted') return;
    started = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
    window.gtag('consent', 'default', denied);
    window.gtag('consent', 'update', {...denied, analytics_storage:'granted'});
    window.gtag('set', 'url_passthrough', false);
    window.gtag('set', context);
    window.gtag('js', new Date());
    window.gtag('config', ID, {
      ...context,
      send_page_view:false,
      allow_google_signals:false,
      allow_ad_personalization_signals:false,
      cookie_prefix:'elanalytics',
      cookie_domain:'none',
      cookie_expires:MAX_AGE / 1000,
      cookie_update:false,
      cookie_flags:'SameSite=Lax;Secure'
    });
    // Exactly one explicit page_view per consented document load.
    // Disable history changes/enhanced measurement in the GA4 web stream before publication.
    window.gtag('event', 'page_view', {...context, send_to:ID});
    tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(tag);
  }
  function deleteMeasurementCookies() {
    try {
      document.cookie.split(';').map(part => part.trim().split('=')[0]).filter(
        name => /^(?:_?elanalytics_)/.test(name)
      ).forEach(name => {
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Secure';
      });
    } catch (e) {}
  }
  function stop() {
    // No consent-update pings after withdrawal; disable destination immediately,
    // delete its dedicated cookies, and reload without loading the third-party tag.
    window['ga-disable-' + ID] = true;
    deleteMeasurementCookies();
    if (started) {
      if (tag) tag.remove();
      window.location.reload();
    }
  }
  function closeBanner() {
    banner.hidden = true;
    if (focusReturn) { settings.focus(); focusReturn = false; }
  }
  function choose(value) {
    choice = value;
    storeChoice(value);
    closeBanner();
    if (value === 'accepted') start(); else stop();
  }
  document.getElementById('el-analytics-accept').addEventListener('click', () => choose('accepted'));
  document.getElementById('el-analytics-reject').addEventListener('click', () => choose('rejected'));
  settings.addEventListener('click', () => {
    focusReturn = true;
    banner.hidden = false;
    title.focus();
  });
  document.addEventListener('click', event => {
    if (choice !== 'accepted' || !started || window['ga-disable-' + ID]) return;
    const link = event.target instanceof Element && event.target.closest('a[data-el-offer]');
    if (!link || !['agenda_llena','negocio_pantalla','consulta_general'].includes(link.dataset.elOffer)) return;
    window.gtag('event', 'offer_click', {...context, send_to:ID, offer_id:link.dataset.elOffer, content_group:'blog'});
    // Leave the original mailto navigation untouched; this is interest, not a submitted lead.
  }, true);

  function syncChoice() {
    const next = readChoice();
    if (next === choice) return;
    choice = next;
    banner.hidden = next !== null;
    if (next === 'accepted') start(); else stop();
  }
  window.addEventListener('storage', event => { if (event.key === KEY || event.key === null) syncChoice(); });
  window.addEventListener('pageshow', event => { if (event.persisted) syncChoice(); });
  choice = readChoice();
  banner.hidden = choice !== null;
  if (choice === 'accepted') start(); else deleteMeasurementCookies();
})();
