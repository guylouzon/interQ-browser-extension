// interQ extension: background (service worker in Chrome/Edge/Opera, event page in Firefox)
if (typeof importScripts === 'function') importScripts('lib/interq.js');   // Firefox loads it through manifest "scripts"

(function () {
  'use strict';
  var IQ = self.InterQ;
  var api = IQ.api;
  var MENU_PAGE = 'interq-save-page';
  var MENU_LINK = 'interq-save-link';

  function badge(tabId, text, color, title) {
    var opt = tabId != null ? { tabId: tabId } : {};
    try {
      api.action.setBadgeText(Object.assign({ text: text }, opt));
      if (text) api.action.setBadgeBackgroundColor(Object.assign({ color: color }, opt));
      api.action.setTitle(Object.assign({ title: title || 'Save to interQ' }, opt));
    } catch (e) { /* tab closed */ }
  }

  // saves without opening the popup (shortcut and right-click menu)
  async function quickSave(url, tabId) {
    badge(tabId, '...', '#607d8b', 'Saving to interQ...');
    var res = await IQ.save(url, []);
    if (res.ok) {
      badge(tabId, '\u2713', '#2e7d32', 'Saved to interQ' + (res.title ? ': ' + res.title.slice(0, 60) : ''));
    } else {
      badge(tabId, '!', '#c62828', res.message ? IQ.MESSAGES[res.reason] + ' ' + res.message : (IQ.MESSAGES[res.reason] || 'Not saved'));
      if (res.reason === 'login') api.tabs.create({ url: IQ.APP_URL });   // the app page shows the sign in form
    }
    setTimeout(function () { badge(tabId, '', '#000000', 'Save to interQ'); }, 3500);
  }

  async function activeTab() {
    var tabs = await api.tabs.query({ active: true, currentWindow: true });
    return tabs && tabs[0];
  }

  api.commands.onCommand.addListener(async function (name) {
    if (name !== 'quick-save') return;     // _execute_action (popup with tags) is handled by the browser
    var tab = await activeTab();
    if (tab) quickSave(tab.url, tab.id);
  });

  api.runtime.onInstalled.addListener(function () {
    if (!api.contextMenus) return;
    api.contextMenus.removeAll(function () {
      api.contextMenus.create({ id: MENU_PAGE, title: 'Save page to interQ', contexts: ['page'] });
      api.contextMenus.create({ id: MENU_LINK, title: 'Save link to interQ', contexts: ['link'] });
    });
  });

  if (api.contextMenus) {
    api.contextMenus.onClicked.addListener(function (info, tab) {
      var tabId = tab ? tab.id : null;
      if (info.menuItemId === MENU_LINK) quickSave(info.linkUrl, tabId);
      else if (info.menuItemId === MENU_PAGE) quickSave(info.pageUrl || (tab && tab.url), tabId);
    });
  }
})();
