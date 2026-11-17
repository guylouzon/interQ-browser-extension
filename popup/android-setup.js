(function () {
  'use strict';
  var IQ = self.InterQ, api = IQ.api;
  var android = /Android/i.test(navigator.userAgent || '') && /Firefox/i.test(navigator.userAgent || '');
  var status = document.getElementById('status');
  if (!android) {
    status.textContent = 'Desktop Firefox keeps its current popup. Android notification setup is not needed here.';
    document.getElementById('allow').disabled = true;
    document.getElementById('check').disabled = true;
    return;
  }
  document.getElementById('allow').addEventListener('click', async function () {
    try {
      var allowed = await api.permissions.request({ permissions: ['notifications'], origins: [IQ.BASE + '/*'] });
      status.textContent = allowed ? 'Extension access allowed. Sign in if needed, then check setup. Also allow Firefox notifications in Android settings.' : 'Access was not granted. Notification-only saving is not ready. You can try again.';
    } catch (e) { status.textContent = 'Could not request access. Open this page from the extension settings and try again.'; }
  });
  document.getElementById('check').addEventListener('click', async function () {
    status.textContent = 'Checking access and sign-in...';
    try {
      if (!(await api.permissions.contains({ permissions: ['notifications'], origins: [IQ.BASE + '/*'] }))) {
        status.textContent = 'First allow access and notifications in step 1.'; return;
      }
      var state = await IQ.checkLogin();
      status.textContent = state === 'in' ? 'Ready. Return to an article and choose interQ from the extension menu. Success is shown only after interQ confirms the save. Android notification visibility still depends on your settings.' : state === 'out' ? 'Sign in or register in step 2, then return here and check again.' : 'Could not reach interQ. Check your connection and try again.';
    } catch (e) { status.textContent = 'Setup could not be confirmed. Check your connection and permissions, then try again.'; }
  });
})();
