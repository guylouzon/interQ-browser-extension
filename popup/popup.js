// interQ extension popup: save the current page with optional tags
(function () {
  'use strict';
  var IQ = self.InterQ;
  var api = IQ.api;
  var $ = function (id) { return document.getElementById(id); };
  var tabUrl = '';

  function status(text, kind) {
    var s = $('status');
    s.textContent = text || '';
    s.className = 'status' + (kind ? ' ' + kind : '');
  }

  function show(needsAccess) {
    $('allow').hidden = !needsAccess;
    $('form').hidden = needsAccess;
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
    $('tags').focus();
  }

  $('form').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    $('save').disabled = true;
    status('Saving...');
    // the last tag may still be typed in the field, cleanTags handles the raw text
    var res = await IQ.save(tabUrl, $('tags').value);
    if (res.ok) {
      status('Saved to interQ \u2713' + (res.title ? ': ' + res.title.slice(0, 60) : ''), 'ok');
      setTimeout(function () { window.close(); }, 900);
      return;
    }
    $('save').disabled = false;
    status(res.message ? IQ.MESSAGES[res.reason] + ' ' + res.message : (IQ.MESSAGES[res.reason] || 'Not saved.'), 'err');
    if (res.reason === 'login') {
      $('view').textContent = 'Sign in to interQ \u203a';
      $('view').href = 'https://interq.link/signup-login.html?source=addon';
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
