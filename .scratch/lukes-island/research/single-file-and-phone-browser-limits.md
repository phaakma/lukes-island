# Single-file and phone browser limits

Researched 30 December 2026. Resolves [ticket 01](../issues/01-single-file-and-phone-browser-limits.md).

Current versions checked: three.js r188 (0.188.0), Vite 8.4.6, vite-plugin-singlefile 2.3.4, Safari 27.3, Chrome 159, Firefox 162.

Labels: **[Source]** a primary source says so. **[Tested]** I ran it on this Windows PC. **[Second-hand]** a third party says so. **[Judgement]** my inference or a rule of thumb. Nothing here was tested on a phone or tablet.

## What this means for the game

1. **Host the game at an HTTPS address for phones and tablets.** Tapping a saved HTML file on an iPhone or iPad opens a preview that does not run scripts, so the game will not start. Desktop players can still double-click the file.
2. **Keep the one-file build, and add one small helper file to the hosted copy.** Dependable offline play from a web address needs a service worker, which cannot live inside the HTML. The game itself stays one file.
3. **On iPhone and iPad, tell players to add the game to the Home Screen first, then start playing.** This removes Safari's address bar and avoids Safari's seven-day save deletion. Progress made in Safari may not carry across.
4. **Do not rely on fullscreen or locking the screen sideways.** iPhone has neither for a game. Show a "turn your device" screen, and pause while the device is upright.
5. **Start with a "Tap to play" button.** That tap starts the sound and, where supported, fullscreen and mouse capture.
6. **Save small and often.** Save at every milestone and whenever the page is hidden. Offer a copy-and-paste save code as a backup.
7. **Aim for a file of 10 MB or less, with 20 MB as the ceiling.** [Judgement]
8. **Aim for a steady 30 frames per second on a mid-range phone.** Start from about 100 draw calls and 100,000 to 200,000 triangles per frame, counting every pass. [Judgement]
9. **Use `WebGLRenderer`, fog, simplified distant scenery and simple shader water.** Avoid mirror-style water on phones.
10. **Measure early.** Put the walkable greybox (ticket 03) on a real phone and look out from the top of the Mountain.

## 1. Bundling into one file

- **three.js is a small part of the budget.** The minified r188 core and WebGL files total 827 KB, or about 200 KB gzipped, before removing unused code. [Tested: measured from the [published package](https://cdn.jsdelivr.net/npm/three/build/)]
- **Embedded binary files grow by about a third**, because base64 uses four characters for every three bytes. [Source: [Base64, MDN](https://developer.mozilla.org/en-US/docs/Glossary/Base64)] A 10 MB file therefore holds roughly 7 MB of real assets.
- **vite-plugin-singlefile suits this job.** It inlines JavaScript and CSS into one HTML file meant to be double-clicked. It does not inline files in Vite's `public` folder, and leftover dynamic `import()` chunks can fail under `file://`. [Source: [vite-plugin-singlefile README](https://github.com/richardtallent/vite-plugin-singlefile)]
- **Check that every asset is inlined.** Vite's own default inlines only assets under 4 KiB. [Source: [Build Options, Vite](https://vite.dev/config/build-options)] Import assets from source code, and make the build fail if the output refers to any other file.
- **Escape `</script`, `<script` and `<!--`** when they appear inside inlined code. [Source: [Scripting, HTML Standard](https://html.spec.whatwg.org/multipage/scripting.html)]
- **Avoid Draco and KTX2 at first.** Their loaders use separate decoder files found by path. [Source: [DRACOLoader](https://threejs.org/docs/pages/DRACOLoader.html), [KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html)] The KTX2 decoder alone is 527 KB before base64. Low-poly models with vertex colours should need neither. [Judgement]
- **Size limit.** I found no primary source that sets one. The 10 MB target and 20 MB ceiling are judgement, based on download time and on the text, decoded bytes and GPU copy all using memory during loading. Sound is likely to be the largest item.

## 2. `file://` compared with hosted

| Where | Does the game run? | Do saves persist? |
|---|---|---|
| Desktop Chrome and Edge, double-clicked | Yes [Tested] | Yes, across restarts [Tested in Chrome] |
| Desktop Firefox, double-clicked | Yes [Tested] | Yes, but tied to that file's location [Tested] |
| Desktop Safari, double-clicked | Not tested | Not tested |
| iPhone and iPad, tapped in Files | **No** [Second-hand] | Not applicable |
| Android, tapped in a file manager | Probably [Judgement from source code] | Unknown |
| Any device, hosted on HTTPS | Yes [Judgement; a hosted canvas game ran in iPhone Safari, Second-hand: Hostsmith] | Yes, subject to section 4 |

### Desktop

- **Inline module scripts work.** An inline `<script type="module">` ran from `file://` in Chrome, Edge and Firefox. So did `data:` and `blob:` fetches, a blob worker, IndexedDB, gzip decompression and a WebGL 2 texture from an embedded image. [Tested, headless]
- **Separate files do not load.** Fetching or importing a neighbouring file failed in all three. [Tested] MDN explains that browsers now treat local files as having opaque origins. [Source: [CORS request not HTTP, MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS/Errors/CORSRequestNotHttp)]
- The HTML Standard agrees: external module scripts need a CORS fetch, while inline scripts have no initial fetch. [Source: [Scripting, HTML Standard](https://html.spec.whatwg.org/multipage/scripting.html)]

### iPhone and iPad

- A hands-on test on an iPhone 15 (iOS 27.0.1, 11 November 2026) found the Files preview ran no JavaScript and a canvas game did not start. Mail and Messages behaved the same, and the share sheet offered no route into Safari. [Second-hand: [How to Open an HTML File on iPhone or iPad, Hostsmith](https://hostsmith.net/blog/open-html-file-on-iphone/)]
- A second test reported the same on iOS 27.2 and iPadOS 26.5, using Apple's simulators. [Second-hand: [How to run a local HTML file with its JavaScript, Convika](https://convika.com/guides/run-html-file-with-javascript-on-iphone-ipad/)]
- Both publishers offer hosting or viewing tools. I found no Apple statement confirming or denying the behaviour. The two agree, so I treat it as reliable enough to plan around.
- A third-party app such as Documents by Readdle can run the file, according to Hostsmith. That is too fiddly to be the main route.

### Android

- Chrome registers to open `content://` links of type `text/html`, which is how file managers usually hand over a file. [Source: [Chrome AndroidManifest.xml](https://raw.githubusercontent.com/chromium/chromium/main/chrome/android/java/AndroidManifest.xml)]
- The source suggests storage is reachable there. `content` is registered as a local scheme on Android, local schemes are exempt from opaque-origin treatment, and local storage is allowed for any non-opaque origin. [Source: [chrome_content_client.cc](https://raw.githubusercontent.com/chromium/chromium/main/chrome/common/chrome_content_client.cc), [security_origin.cc](https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/renderer/platform/weborigin/security_origin.cc), [security_origin.h](https://raw.githubusercontent.com/chromium/chromium/main/third_party/blink/renderer/platform/weborigin/security_origin.h)]
- `content` is not in the default list of schemes "that can be used by web to store data". [Source: [url_util.cc](https://raw.githubusercontent.com/chromium/chromium/main/url/url_util.cc)] I did not establish what that omission changes, so whether saves last is unknown.

### Hosted and offline

- A service worker script must have an `http` or `https` address, so it cannot be embedded as `blob:` or `data:`. [Source: [Service Workers specification](https://w3c.github.io/ServiceWorker/)] Registration from `file://` failed in Chrome. [Tested]
- Installing as a web app needs HTTPS or localhost. [Source: [Making PWAs installable, MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)]
- Without a service worker, offline launch depends on the browser's ordinary cache, which should not be trusted. [Judgement]

## 3. Screen, sound and input

| Feature | Desktop | Android Chrome | iPad | iPhone |
|---|---|---|---|---|
| Fullscreen for a game | Yes | Yes | Partial | **No** |
| Orientation lock | No (Chrome, Safari) | Yes, in fullscreen | No | No |
| Pointer lock | Yes | From Chrome 144 | No | No |
| Screen wake lock | Yes | Yes | Yes | Yes |

Source: [MDN browser-compat-data](https://github.com/mdn/browser-compat-data) (`Element`, `ScreenOrientation`, `WakeLock`).

- **iPhone fullscreen.** WebKit's request to add it is still open, last updated 30 October 2026. [Source: [WebKit bug 206854](https://bugs.webkit.org/show_bug.cgi?id=206854)] The compatibility data says "Only available on iPad, not on iPhone". The [Safari 27.3 notes](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/) include an element-fullscreen fix "on iOS" without naming the device, so check `document.fullscreenEnabled` at run time and never depend on it.
- **iPad fullscreen.** The same compatibility data says an overlay button cannot be removed and swiping down exits, "making it unsuitable for some use cases like games". Drag-to-look could trigger that, so prefer the Home Screen route on iPad too.
- **Home Screen.** From iOS and iPadOS 26, every site added to the Home Screen opens as a web app by default. [Source: [WebKit Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)]
- **Orientation.** Chrome requires fullscreen before locking, unless the platform waives it. [Source: [screen_orientation_provider.cc](https://raw.githubusercontent.com/chromium/chromium/main/content/browser/screen_orientation/screen_orientation_provider.cc)] Safari also ignores the web app manifest's `orientation` setting. [Source: [manifest orientation data](https://raw.githubusercontent.com/mdn/browser-compat-data/main/manifests/webapp/orientation.json)]
- **Pointer lock.** It needs a click. Asking again straight after the player presses Esc fails, so show a "Click to resume" screen and handle rejection. If requesting fullscreen as well, request pointer lock first. [Source: [requestPointerLock, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestPointerLock)]
- **Pointer lock and fullscreen under `file://`** were inconclusive, because headless Chrome refused both. Offer click-and-drag looking as a fallback.
- **Duck key.** Do not use Ctrl: Ctrl+W closes the tab while walking forward. Use C or Shift. [Judgement from general browser behaviour]
- **Sound.** An `AudioContext` created before a user gesture starts suspended and needs `resume()`. [Source: [Autoplay policy in Chrome](https://developer.chrome.com/blog/autoplay)] Create or resume it in the "Tap to play" handler, and resume again when the player returns.
- **iOS silent switch.** Safari 16.4 and later offers `navigator.audioSession.type`, which declares the kind of sound being played. [Source: [AudioSession, MDN](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession)] Whether `"playback"` makes game sound ignore the silent switch needs a device test.
- **Multi-touch.** Use pointer events and track each finger by `pointerId`. [Source: [Multi-touch interaction, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction)] Set `touch-action: none` on the game area to stop browser panning and zooming. [Source: [touch-action, MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action)]

## 4. Saving

- **Space is not a concern.** Browsers allow up to 5 MiB of local storage per origin. [Source: [Storage quotas and eviction criteria, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)] Quest progress should be a few kilobytes.
- **Safari deletes saves after seven days of Safari use without interaction with the site.** These are days Safari is used, not calendar days. [Source: [Full Third-Party Cookie Blocking and More, WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)] A family that leaves the game for a couple of weeks while still using Safari could lose a save.
- **Home Screen web apps are exempt from that rule**, and their data is kept separate from Safari's. [Source: [Tracking Prevention in WebKit](https://webkit.org/tracking-prevention/)]
- **Low storage can still cause deletion.** Sites in persistent mode might be spared. [Source: [Updates to Storage Policy, WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/)] Call `navigator.storage.persist()`, but treat it as a request. From `file://` it returned false in Chrome and Edge, and got no answer within three seconds in Firefox. [Tested]
- **`file://` saving is officially undefined** and may change at any time. [Source: [localStorage, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)]
  - Chrome and Edge shared one store between files in different folders. This differs from MDN's description. Use a distinctive save key. [Tested]
  - Firefox kept a separate store for each file, so moving or renaming the file loses the save. [Tested]
- **Save when the page is hidden.** The change to `hidden` is the last event a page can reliably observe. [Source: [visibilitychange, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event)]
- **Handle failure.** Wrap storage calls in `try`/`catch`, and tell the player if saving is unavailable. Private browsing usually deletes data at the end of the session.

## 5. Performance budget for a mid-range phone

No primary source gives a phone budget for three.js, and third-party figures conflict widely. One widely quoted target is under 100 draw calls and under 100,000 vertices, attributed to three.js contributor Don McCurdy. [Second-hand: [100 Three.js Tips, Utsubo](https://www.utsubo.com/blog/threejs-best-practices-100-tips)]

**Starting budget [Judgement, to be replaced by measurements]**

| Item | Phone | Desktop |
|---|---|---|
| Frame rate | Steady 30 | 60 |
| Draw calls per frame, all passes | About 100, ceiling 150 | About 300 |
| Triangles per frame, all passes | 100,000 to 200,000 | Up to 1 million |
| Render resolution | Pixel ratio capped at 1.5, dropping to 1 if slow | Capped at 2 |
| Shadow-casting lights | One at most, near the player only | One |
| Textures | Few, 1024 px or smaller | 2048 px or smaller |

**Why, and how to reach it**

- **Renderer.** The r188 manual calls `WebGLRenderer` the recommended choice for pure WebGL 2 applications and `WebGPURenderer` still experimental. [Source: [WebGPURenderer, three.js manual](https://raw.githubusercontent.com/mrdoob/three.js/r188/manual/pages/webgpurenderer.html)]
- **Resolution.** A phone with a pixel ratio of 3 renders nine times the pixels. [Source: [Responsive Design, three.js manual](https://raw.githubusercontent.com/mrdoob/three.js/r188/manual/pages/responsive.html)]
- **Draw calls.** Use [`InstancedMesh`](https://threejs.org/docs/pages/InstancedMesh.html) for repeated trees and rocks, and [`BatchedMesh`](https://threejs.org/docs/pages/BatchedMesh.html) or merged geometry for mixed scenery. [Source: three.js docs]
- **Shadows.** Every shadow-casting light redraws the objects that cast shadows. [Source: [Shadows, three.js manual](https://raw.githubusercontent.com/mrdoob/three.js/r188/manual/pages/shadows.html)] Bake what is static.
- **Water.** The three.js `Water` object renders the scene again from a mirrored camera. [Source: [Water.js r188](https://raw.githubusercontent.com/mrdoob/three.js/r188/examples/jsm/objects/Water.js)] That could nearly double the cost. Use animated shader water with a sky-coloured tint on phones. [Judgement]
- **Long views.** From the Mountain and in flight, both islands may be visible at once. [Judgement]
  - Split the terrain into chunks so off-screen parts are skipped.
  - Use [`LOD`](https://threejs.org/docs/pages/LOD.html) to swap in simpler distant models, and hide small props early.
  - Let fog and haze cover the changeover. Fog alone does not reduce work; the far distance must also be hidden.
  - Keep a single very simple model of the other island for distant views.
- **Flickering at distance.** Keep the camera's near distance as large as comfortable. `reversedDepthBuffer` is faster and more accurate than the logarithmic option, but needs the `EXT_clip_control` extension. [Source: [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)]
- **Heat.** Devices hold peak performance only for a limited time before slowing down. [Source: [Thermal API, Android Developers](https://developer.android.com/games/optimize/adpf/thermal)] With 60 to 90 minutes of play, lower quality automatically when frames run slow. [Judgement]

## 6. Open questions needing a real device

1. **iPhone and iPad:** does tapping the finished file in Files fail as reported?
2. **Android:** does a downloaded file run in Chrome, and does its save survive a force-stop, a re-download and a different file manager?
3. **Home Screen:** does the hosted game launch in aeroplane mode, and does its save remain after more than a week?
4. **iPhone sound:** what happens with the silent switch on, and after a phone call?
5. **Touch edges:** do system swipes interrupt the move and look controls in the Home Screen app?
6. **Frame rate:** what does the greybox manage from the Mountain and in flight, at the start and after 15 minutes or more?
7. **Memory:** does a 10 MB to 20 MB build load reliably on an older phone or tablet?
8. **Desktop, normal window:** do pointer lock and fullscreen work from `file://` in Chrome, Edge, Firefox and Safari on Mac?
9. **iPhone fullscreen:** does `document.fullscreenEnabled` return true on iOS 27.3?

Two choices are for the people making the game: which phones and tablets it must run on, and where it will be hosted.

## Test method

I opened a throwaway page from `file://` in headless Chrome, Edge and Firefox on Windows 11, using fresh browser profiles. Chrome and Firefox were closed and reopened with the same page, then given a copy in another folder. Edge was run once for each folder. Firefox's automation defaults relax its local-file rules, so the results above come from a run with those defaults turned off.
