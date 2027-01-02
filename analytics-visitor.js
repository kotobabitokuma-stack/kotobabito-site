/* Analytics labels only: never an authentication or authorization mechanism. */
(function () {
  'use strict';
  const key = 'kotobabito_analytics_admin';
  const aiKey = 'kotobabito_analytics_ai_source';
  const cookieKey = '__Host-kotobabito_analytics_admin';
  const providers = [
    ['chatgpt', ['chatgpt.com', 'chat.openai.com'], ['chatgpt', 'chatgpt.com', 'chat.openai.com', 'openai']],
    ['claude', ['claude.ai'], ['claude', 'claude.ai']],
    ['gemini', ['gemini.google.com'], ['gemini', 'gemini.google.com']],
    ['perplexity', ['perplexity.ai', 'www.perplexity.ai'], ['perplexity', 'perplexity.ai']],
    ['copilot', ['copilot.microsoft.com'], ['copilot', 'copilot.microsoft.com']],
    ['grok', ['grok.com', 'www.grok.com'], ['grok', 'grok.com']],
    ['deepseek', ['chat.deepseek.com'], ['deepseek', 'chat.deepseek.com']],
    ['poe', ['poe.com'], ['poe', 'poe.com']],
    ['mistral', ['chat.mistral.ai'], ['mistral', 'le-chat', 'chat.mistral.ai']]
  ];
  function readStorage(storage, name) {
    try { return window[storage].getItem(name); } catch (_) { return null; }
  }
  function writeStorage(storage, name, value) {
    try {
      if (value === null) window[storage].removeItem(name);
      else window[storage].setItem(name, value);
    } catch (_) { /* Storage can be blocked. */ }
  }
  function readCookie(value) {
    try { return document.cookie.split(';').some(part => part.trim() === cookieKey + '=' + value); }
    catch (_) { return false; }
  }
  function visitorType() {
    const saved = readStorage('localStorage', key);
    if (saved === '1' || saved === '2') return saved === '1' ? 'admin' : 'development';
    if (readCookie('2')) return 'development';
    return readCookie('1') ? 'admin' : 'public';
  }
  function setVisitor(type) {
    if (!['admin', 'public', 'development'].includes(type)) return false;
    const value = type === 'admin' ? '1' : type === 'development' ? '2' : null;
    writeStorage('localStorage', key, value);
    // Host-only, no user ID; no sharing with the app subdomains.
    try {
      if (location.protocol === 'https:') {
        document.cookie = cookieKey + '=' + (value || '') +
          '; Path=/; Secure; SameSite=Lax; Max-Age=' + (value ? 31536000 : 0);
      }
    } catch (_) { /* Local storage may still work. */ }
    return visitorType() === type;
  }
  function setAdmin(enabled) { return setVisitor(enabled ? 'admin' : 'public'); }
  function fromValue(value, index) {
    const normalized = (value || '').trim().toLowerCase();
    const match = providers.find(provider => provider[index].includes(normalized));
    return match ? match[0] : null;
  }
  function aiSource() {
    let source = null;
    try {
      const here = new URL(location.href);
      const utm = here.searchParams.get('utm_source');
      const refer = document.referrer ? new URL(document.referrer) : null;
      source = fromValue(utm, 2) || (refer && fromValue(refer.hostname, 1));
      // Carry known AI source along same-origin navigation in this tab only.
      // Unknown/direct visits and other campaigns must not be called AI visits.
      if (!source && !utm && refer && refer.origin === here.origin) {
        const saved = readStorage('sessionStorage', aiKey);
        if (providers.some(provider => provider[0] === saved)) source = saved;
      }
    } catch (_) { /* No guess if the URL/referrer is unavailable. */ }
    writeStorage('sessionStorage', aiKey, source);
    return source || 'not_detected';
  }
  function parameters() {
    return { visitor_type: visitorType(), ai_referral_source: aiSource() };
  }
  // Existing open tabs should use the updated flag on subsequent events.
  function refreshVisitorType() {
    if (typeof window.gtag === 'function') window.gtag('set', { visitor_type: visitorType() });
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) refreshVisitorType();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) refreshVisitorType(); });
  window.KotobabitoAnalytics = { visitorType, setAdmin, setVisitor, parameters };
}());
