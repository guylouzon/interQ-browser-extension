# Save to interQ (browser extension)

Save the page you are on to interQ with one click or one shortcut, with optional tags. "View saved" opens https://interq.link/app/app.html.

One code base, Manifest V3, plain JavaScript (no build step, no dependencies).

| Browser | How |
|---|---|
| Chrome, Edge, Brave, Opera, Vivaldi | load the repo folder as is (`manifest.json` at the root) |
| Firefox 115+ | `./build.sh`, then load `dist/firefox/manifest.json` |
| Safari (macOS) | not built or tested here, see below |

## What it does
- Toolbar button: popup with the page title, an optional tags box (comma separated, recent tags are suggested) and Save.
- `Alt+Shift+Q`: opens the popup, tags box focused, Enter saves. (`_execute_action`)
- `Alt+Shift+S`: saves right away, no tags. The icon shows a green check, or a red ! with the reason as its tooltip. (`quick-save`)
- Right-click: "Save page to interQ" and "Save link to interQ".
- "View saved": opens interq.link/app/app.html, reusing a tab that is already open.
- Shortcuts can be changed in `chrome://extensions/shortcuts` (Firefox: Add-ons > gear > Manage Extension Shortcuts).

## How a save reaches interQ
Same call the web app makes when you paste a url (`app.html`, form `.fetchform`, `catalog/controller/retailer/obj.php`, `iaction=fetchnadd`):

    POST https://interq.link/index.php?route=retailer/obj&otype=item
    iaction=fetchnadd & fetchurl=<page url> & tags=<a,b,c>   (tags left out when empty)

Authentication is the interQ session cookie (SameSite=Lax, httponly) that the browser already has once you are signed in at interq.link. The extension has host access to https://interq.link only, so its request carries that cookie. No password or token is stored by the extension. The server fetches the title/description/image of the url itself.

Before each save the extension asks `index.php?route=retailer/app/json&ftype=constants`, which returns your member id (`me`) when signed in. If you are not signed in nothing is posted, and the extension opens the interQ app page so you can sign in.

The save request carries `format=json`. With the server patch (`interq-obj-json`, `catalog/controller/retailer/obj.php`) interQ answers with a short JSON body, and the extension shows "Saved" only when it gets an item id above 0:

    {"status":"ok","obj_id":123,"title":"Page title"}          saved
    {"status":"error","error":"<reason>"}                      not saved (e.g. the page could not be fetched), or error "login"

Without the patch a plain save only gets a redirect, which says nothing, so the extension reports "interQ didn't confirm the save" instead of a false "Saved". (A session that has already loaded the app feed gets obj.php's old JSON, which also carries obj_id, and is understood too.)

## Test checklist (per browser)
0. Apply the obj.php server patch first (otherwise every save ends with "didn't confirm").
1. Load the extension (below). Open https://interq.link/app/app.html and sign in.
2. Open any article. Click the icon, type `test, demo`, press Enter. Popup says Saved.
3. The popup shows "Saved to interQ: <title>". Open the app ("View saved"). The item is at the top, tagged `test` and `demo`.
4. Press `Alt+Shift+S` on another article: green check on the icon. Check the app again.
5. Right-click a link, "Save link to interQ".
6. Sign out in the app, press `Alt+Shift+S`: red ! on the icon and the app page opens.
7. Open `chrome://extensions` (or about:blank): the popup says the page can't be saved.

### Chrome / Edge / Brave / Opera / Vivaldi
`chrome://extensions` (Edge: `edge://extensions`, Opera: `opera://extensions`) > Developer mode > Load unpacked > select this folder.

### Firefox
`./build.sh`, then `about:debugging#/runtime/this-firefox` > Load Temporary Add-on > `dist/firefox/manifest.json`. Firefox may not grant site access at install: the popup then shows "Allow access to interq.link". Click it once (or Add-ons > the extension > Permissions). A temporary add-on is removed when Firefox closes. For a permanent install the add-on has to be signed (AMO, unlisted works).

### Safari (macOS, not covered by the tests here)
The same files should convert: `xcrun safari-web-extension-converter <this folder>` (needs Xcode), then run the app and enable the extension in Safari settings. Safari restricts cookies for extensions more than the others, so test the sign in/save flow first. It also needs the Apple developer program to distribute.

## Files
    manifest.json            Chrome/Edge/Opera/Brave/Vivaldi (service worker)
    manifest.firefox.json    Firefox variant (event page, gecko id save@interq.link). build.sh copies it as manifest.json
    background.js            shortcut, right-click menu, badge
    lib/interq.js            save, login check, tags, shared by background and popup
    popup/                   popup html, css, js
    images/                  icons 16/48/128
    test/lib.test.js         `node test/lib.test.js`, stubbed fetch, 30 or so assertions
    build.sh                 packages into dist/

## Notes
- Permissions: `activeTab` (read the current page's url on click or shortcut), `contextMenus`, `storage` (recent tags only, local), and host access to interq.link. No content scripts, no access to other sites, no analytics.
- Reference: Pocket's extension (github.com/Pocket/extension-save-to-pocket, MIT) was read for the manifest shape and the shortcut/save-action design. No code was copied. Unlike Pocket's it has no content-script overlay and no build step.
- Replaces the earlier bookmark-sync placeholder (it pulled a feed into bookmark folders). Its files `background.js`, `popup.html`, `popup.js`, `styles.css` and `manifest.json` from that version are gone or replaced, see MIGRATE below.

## Follow ups (not done)
- Duplicate handling: what interQ answers when the same URL is saved twice was not checked.
- Fetching the member's real tag list for suggestions (only recently used tags are suggested now).
- Store listings (Chrome Web Store, Edge Add-ons, AMO) and screenshots.

## MIGRATE (if this goes into the existing GitHub repo guylouzon/interQ-chrome-extension)
That repo holds the old template: `manifest.json`, `background.js`, `popup.html`, `popup.js`, `styles.css`, `README.md`, `images/icon16|48|128.png`. After copying these files over it:

    git rm popup.html popup.js styles.css
