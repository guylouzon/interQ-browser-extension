// interQ extension: shared code (background + popup). plain script, no build step, no dependencies.
// save path = the same endpoint the interQ web app uses for "paste a url": POST index.php?route=retailer/obj&otype=item
// with iaction=fetchnadd, fetchurl and (optional) tags, authenticated by the interQ session cookie of the browser.
(function (g) {
  'use strict';

  var api = g.browser || g.chrome;               // Firefox has browser.*, Chrome/Edge/Opera/Brave have chrome.* (promises in MV3)
  var BASE = 'https://interq.link';
  var SAVE_URL = BASE + '/index.php?route=retailer/obj&otype=item&format=json';   // format=json: obj.php answers {status, obj_id, title} or {status:'error', error} (needs the server patch 0003)
  var PROBE_URL = BASE + '/index.php?route=retailer/app/json&ftype=constants';  // returns {"me": <member id>, ...}; me is empty when nobody is logged in
  var APP_URL = BASE + '/app/app.html';
  var ORIGINS = [BASE + '/*'];
  var MAX_TAGS = 20;
  var MAX_TAG_LEN = 40;
  var RECENT_KEY = 'recentTags';

  // only normal web pages can be saved (not chrome://, about:, file:, the interQ app itself)
  function isSavable(url) {
    if (typeof url !== 'string') return false;
    try {
      var u = new URL(url);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      return true;
    } catch (e) { return false; }
  }

  // "News, AI ,, tools" -> ["news","ai","tools"]. the server splits on commas and lower-cases, so do the same here
  function cleanTags(input) {
    var raw = Array.isArray(input) ? input : String(input || '').split(',');
    var out = [];
    raw.forEach(function (t) {
      t = String(t).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, MAX_TAG_LEN);
      if (t && out.indexOf(t) === -1 && out.length < MAX_TAGS) out.push(t);
    });
    return out;
  }

  async function hasAccess() {
    if (!api.permissions || !api.permissions.contains) return true;
    try { return await api.permissions.contains({ origins: ORIGINS }); } catch (e) { return false; }
  }

  // Firefox (MV3) does not always grant host access at install. must be called from a click
  async function requestAccess() {
    if (!api.permissions || !api.permissions.request) return true;
    try { return await api.permissions.request({ origins: ORIGINS }); } catch (e) { return false; }
  }

  // 'in' | 'out' | 'error'
  async function checkLogin() {
    var r;
    try {
      r = await fetch(PROBE_URL, { credentials: 'include', cache: 'no-store' });
    } catch (e) { return 'error'; }
    if (!r.ok) return 'error';
    var data;
    try { data = JSON.parse(await r.text()); } catch (e) { return 'out'; }  // an html page = login page / challenge, not our json
    return data && Number(data.me) > 0 ? 'in' : 'out';
  }

  // returns {ok:true, obj_id, title} or {ok:false, reason:'url'|'access'|'login'|'network'|'server'|'unconfirmed', message?}
  // 'Saved' is only reported when interQ answers with an item id above 0
  async function save(url, tags) {
    if (!isSavable(url)) return { ok: false, reason: 'url' };
    if (!(await hasAccess())) return { ok: false, reason: 'access' };
    var state = await checkLogin();
    if (state === 'out') return { ok: false, reason: 'login' };
    if (state === 'error') return { ok: false, reason: 'network' };
    var list = cleanTags(tags);
    var body = new URLSearchParams();
    body.set('iaction', 'fetchnadd');
    body.set('fetchurl', url);
    if (list.length) body.set('tags', list.join(','));      // left out when empty, the server would add an empty tag
    var r, text;
    try {
      r = await fetch(SAVE_URL, {
        method: 'POST', credentials: 'include', redirect: 'manual', cache: 'no-store',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString()
      });
      text = (r.type === 'opaqueredirect') ? '' : await r.text();
    } catch (e) { return { ok: false, reason: 'network' }; }
    if (r.status >= 500) return { ok: false, reason: 'server' };
    var data = null;
    try { data = JSON.parse(text); } catch (e) { data = null; }
    // success: obj_id > 0 (the patched server answer, also what a json-mode session returns on its own)
    if (data && Number(data.obj_id) > 0 && data.status !== 'error') {
      if (list.length) await rememberTags(list);
      return { ok: true, obj_id: Number(data.obj_id), title: String(data.title || '') };
    }
    if (data && data.status === 'error') {
      if (data.error === 'login') return { ok: false, reason: 'login' };
      return { ok: false, reason: 'server', message: String(data.error || '').slice(0, 200) };
    }
    if (data && !Array.isArray(data) && data.item_id === 0 && data.title) return { ok: false, reason: 'server', message: String(data.title).slice(0, 200) };   // the empty template of an unpatched json-mode session
    // a redirect or anything else: interQ did not say whether it saved (server patch missing)
    return { ok: false, reason: 'unconfirmed' };
  }

  async function rememberTags(list) {
    try {
      var s = await api.storage.local.get(RECENT_KEY);
      var cur = Array.isArray(s[RECENT_KEY]) ? s[RECENT_KEY] : [];
      var merged = cleanTags(list.concat(cur)).slice(0, 30);     // newest first
      var o = {}; o[RECENT_KEY] = merged;
      await api.storage.local.set(o);
    } catch (e) { /* storage is a convenience only */ }
  }

  async function recentTags() {
    try {
      var s = await api.storage.local.get(RECENT_KEY);
      return Array.isArray(s[RECENT_KEY]) ? s[RECENT_KEY] : [];
    } catch (e) { return []; }
  }

  // opens the saved list: reuse an open interQ app tab if there is one
  async function openSaved() {
    try {
      var tabs = await api.tabs.query({ url: APP_URL + '*' });
      if (tabs && tabs.length) {
        await api.tabs.update(tabs[0].id, { active: true });
        if (api.windows && tabs[0].windowId != null) await api.windows.update(tabs[0].windowId, { focused: true });
        return;
      }
    } catch (e) { /* fall through, open a new tab */ }
    await api.tabs.create({ url: APP_URL });
  }

  var MESSAGES = {
    url: "This page can't be saved (only http and https pages).",
    access: 'Allow access to interq.link to save.',
    login: 'Sign in to interQ first.',
    network: "Couldn't reach interQ. Try again.",
    server: 'interQ could not save this page.',
    unconfirmed: "interQ didn't confirm the save. The server update (obj.php format=json) may be missing."
  };

  g.InterQ = {
    api: api, BASE: BASE, APP_URL: APP_URL, MESSAGES: MESSAGES,
    isSavable: isSavable, cleanTags: cleanTags, hasAccess: hasAccess, requestAccess: requestAccess,
    checkLogin: checkLogin, save: save, recentTags: recentTags, openSaved: openSaved
  };
})(typeof self !== 'undefined' ? self : this);
