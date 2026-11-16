// interQ extension popup: save the current page with optional tags
// Firefox for Android: optional quick-save mode - when the user opts in, opening
// the popup saves immediately instead of showing the tag form. Every other
// browser (desktop Firefox, all Chromium builds) sees no change: everything new
// is gated behind the Firefox-Android user-agent check below.
(function () {
  'use strict';
  var IQ = self.InterQ;
  var api = IQ.api;
  var $ = function (id) { return document.getElementById(id); };
  var tabUrl = '';

  var QS_KEY = 'quickSaveOnOpen';
  // Gate on Firefox for Android specifically: its UA carries both "Android" and
  // "Firefox". Chromium builds (desktop or Android) never carry "Firefox", and
  // desktop Firefox never carries "Android", so both keep the unchanged form.
  var isAndroid = /Android/i.test(navigator.userAgent || '') && /Firefox/i.test(navigator.userAgent || '');

  function status(text, kind) {
    var s = $('status');
    s.textContent = text || '';
    s.className = 'status' + (kind ? ' ' + kind : '');
  }

  function show(needsAccess) {
    $('allow').hidden = !needsAccess;
    $('form').hidden = needsAccess;
  }

  var saving = false;
  // Shared by the tag form and by Android quick-save. Returns true when interQ
  // confirmed the save.
  async function doSave(rawTags) {
    saving = true;
    $('save').disabled = true;
    status('Saving...');
    var res = await IQ.save(tabUrl, rawTags);
    saving = false;
    if (res.ok) {
      status('Saved to interQ \u2713' + (res.title ? ': ' + res.title.slice(0, 60) : ''), 'ok');
      return true;
    }
    $('save').disabled = false;
    status(res.message ? IQ.MESSAGES[res.reason] + ' ' + res.message : (IQ.MESSAGES[res.reason] || 'Not saved.'), 'err');
    if (res.reason === 'login') {
      $('view').textContent = 'Sign in to interQ \u203a';
      $('view').href = 'https://interq.link/signup-login.html?source=addon';
    }
    return false;
  }

  async function init() {
    var tabs = await api.tabs.query({ active: true, currentWindow: true });
    var tab = tabs && tabs[0];
    tabUrl = (tab && tab.url) || '';
    $('ptitle').textContent = (tab && tab.title) || tabUrl || 'No page';
    try { $('phost').textContent = new URL(tabUrl).host; } catch (e) { $('phost').textContent = ''; }

    var list = await IQ.recentTags();
    list.forEach(function (t) { var o = document.createElement('option'); o.value = t; $('recent').appendChild(o); });

    if (!IQ.isSavable(tabUrl)) { $('save').disabled = true; $('tags').disabled = true; status(IQ.MESSAGES.url, 'err'); return; }
    if (!(await IQ.hasAccess())) { show(true); status(IQ.MESSAGES.access, 'err'); return; }

    if (isAndroid) {
      // Android-only quick-save: the popup is a full-screen overlay there, so
      // saving on open turns menu > Add-ons > interQ into a 3-tap save with the
      // result shown in the overlay. Opt-in, persisted; the tag form is one
      // uncheck away. Nothing here runs on desktop.
      document.body.classList.add('android');
      $('qsrow').hidden = false;
      var stored = await api.storage.local.get(QS_KEY);
      if (stored && stored[QS_KEY]) {
        $('qs').checked = true;
        $('form').hidden = true;
        await doSave('');   // stays open on purpose: the overlay shows the result
        return;
      }
    }
    $('tags').focus();
  }

  $('form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    // the last tag may still be typed in the field, cleanTags handles the raw text
    if (await doSave($('tags').value)) {
      setTimeout(function () { window.close(); }, 900);
    }
  });

  $('qs').addEventListener('change', async function () {
    var o = {}; o[QS_KEY] = $('qs').checked;
    try { await api.storage.local.set(o); } catch (e) { /* convenience only */ }
    if (!$('qs').checked) {
      $('form').hidden = false;
      if (!saving) $('save').disabled = false;   // a quick-save may have just disabled it
    }
  });

  $('allow').addEventListener('click', async function () {
    if (await IQ.requestAccess()) { show(false); status(''); $('tags').focus(); }
    else status(IQ.MESSAGES.access, 'err');
  });

  $('view').addEventListener('click', async function (ev) {
    ev.preventDefault();
    if ($('view').getAttribute('href') === 'https://interq.link/signup-login.html?source=addon') {
      await api.tabs.create({ url: 'https://interq.link/signup-login.html?source=addon' });
    } else {
      await IQ.openSaved();
    }
    window.close();
  });

  init();
})();
