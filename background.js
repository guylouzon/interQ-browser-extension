// interQ extension: background (service worker in Chrome/Edge/Opera, event page in Firefox)
if (typeof importScripts === 'function') importScripts('lib/interq.js');   // Firefox loads it through manifest "scripts"

(function () {
  'use strict';
  var IQ = self.InterQ;
  var api = IQ.api;
  var MENU_PAGE = 'interq-save-page';
  var MENU_LINK = 'interq-save-link';

  // Android uses the action event, never an HTML popup, for routine saves.
  // Registered synchronously so Firefox can wake this event page for a tap.
  var androidReady = null;
  var notices = new Map();
  var savingTabs = new Set();
  var SETUP_KEY = 'androidNotificationSetupV1';
  var SIGN_IN = 'https://interq.link/signup-login.html?source=addon';
  function isAndroidFirefox() {
    return /Android/i.test(navigator.userAgent || '') && /Firefox/i.test(navigator.userAgent || '');
  }
  function androidInit() {
    if (!androidReady) androidReady = (async function () {
      if (!isAndroidFirefox()) return false;
      await api.action.setPopup({ popup: '' });
      return true;
    })();
    return androidReady;
  }
  async function notifyResult(message, destination) {
    try {
      if (!(await api.permissions.contains({ permissions: ['notifications'] }))) return;
      var id = await api.notifications.create({
        type: 'basic', iconUrl: api.runtime.getURL('images/icon48.png'),
        title: 'interQ', message: message
      });
      if (destination) {
        notices.set(id, destination);
        // Persist destinations across event-page suspension. Never store saved URLs.
        var item = {}; item['notice:' + id] = destination;
        await api.storage.session.set(item);
      }
    } catch (e) { /* OS/user settings may suppress notifications; never open a page instead. */ }
  }
  async function androidSave(tab) {
    if (!tab || savingTabs.has(tab.id)) return;
    savingTabs.add(tab.id);
    try {
      // Do not save silently if the user declined notification-only setup.
      if (!(await api.permissions.contains({ permissions: ['notifications'] }))) return;
      var res = await IQ.save(tab.url, []);
      if (res.ok) await notifyResult('Saved to interQ.', IQ.APP_URL);
      else if (res.reason === 'login') await notifyResult('Not saved. Tap to sign in to interQ again.', SIGN_IN);
      else if (res.reason === 'access') await notifyResult('Not saved. Tap to allow interQ access.', api.runtime.getURL('popup/android-setup.html'));
      else await notifyResult(res.reason === 'unconfirmed' ? 'Save not confirmed. Check interQ before retrying.' : (IQ.MESSAGES[res.reason] || 'Not saved. Try again.'));
    } catch (e) { await notifyResult('Save not confirmed. Check interQ before retrying.'); }
    finally { savingTabs.delete(tab.id); }
  }
  api.action.onClicked.addListener(async function (tab) {
    try { if (await androidInit()) await androidSave(tab); } catch (e) { /* no page fallback */ }
  });
  var noticeListenersRegistered = false;
  function registerNoticeListeners() {
    if (noticeListenersRegistered || !api.notifications) return;
    noticeListenersRegistered = true;
    api.notifications.onClicked.addListener(async function (id) {
      if (!isAndroidFirefox()) return;
      try {
        var key = 'notice:' + id;
        var stored = await api.storage.session.get(key);
        var dest = notices.get(id) || stored[key];
        if (dest && [IQ.APP_URL, SIGN_IN, api.runtime.getURL('popup/android-setup.html')].includes(dest)) {
          await api.tabs.create({ url: dest });
        }
        notices.delete(id); await api.storage.session.remove(key);
        await api.notifications.clear(id);
      } catch (e) { /* notification was dismissed or permissions changed */ }
    });
    api.notifications.onClosed.addListener(function (id) {
      notices.delete(id);
      api.storage.session.remove('notice:' + id).catch(function () {});
    });
  }
  registerNoticeListeners();
  if (api.permissions.onAdded) api.permissions.onAdded.addListener(registerNoticeListeners);
  api.runtime.onInstalled.addListener(async function (details) {
    if (!isAndroidFirefox() || !['install', 'update'].includes(details.reason)) return;
    try {
      await androidInit();
      var state = await api.storage.local.get(SETUP_KEY);
      if (!state[SETUP_KEY]) {
        await api.tabs.create({ url: api.runtime.getURL('popup/android-setup.html') });
        var value = {}; value[SETUP_KEY] = true; await api.storage.local.set(value);
      }
    } catch (e) { /* setup can be reopened from extension settings */ }
  });
  androidInit().catch(function () {});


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
    if (await androidInit()) return androidSave({ url: url, id: tabId });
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
    if (tab) return quickSave(tab.url, tab.id);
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
