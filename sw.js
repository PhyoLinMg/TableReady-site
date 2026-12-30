// TableReady's service worker: once the app has been opened, it opens again without a connection.
// The page and its code are stored when the worker installs. The people are large, so they are stored the
// first time they are used, at the level of graphics this machine uses.
// The build fills in the lists below (see the offline plugin in vite.config.ts). Development never registers it.

const SHELL = ["assets/Medal-o4WZf9Kr.js","assets/Room-CVaxrZYs.js","assets/Stage3D-B14-Pwgc.js","assets/brass-BEPlgSZl.js","assets/cashier-noaB1ieB.jpg","assets/doors-6s4Htfjt.jpg","assets/index-BPEqlBfC.css","assets/index-Dahc1ttC.js","assets/person-Cm2bbtnv.js","assets/three.core-BxYGjiQ4.js","assets/three.module-BAc_N9xt.js"];
const SHELL_CACHE = "tableready-shell-78cca43766dd";
const PEOPLE_CACHE = "tableready-people-668e874d9738";
const FONTS_CACHE = "tableready-fonts";
const KEEP = [SHELL_CACHE, PEOPLE_CACHE, FONTS_CACHE];

// How to ask for the page: past the copy the browser itself holds on to for some minutes (GitHub Pages says ten).
// Just after a deploy that copy is still the old version's, and the files it needs are gone.
const ANEW = { cache: "no-cache" };

// No skipping the wait: a new version takes over only once every tab of the old one has closed. Otherwise it would
// clear the old files from under an open tab that still has parts of the old version to load.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll([new Request("./", ANEW), ...SHELL])));
});

// A new version clears out the old one's files.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("tableready-") && !KEEP.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const scope = new URL(self.registration.scope);

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    event.respondWith(fresh(request));
    return;
  }
  if (url.origin === scope.origin && url.pathname.startsWith(scope.pathname)) {
    const path = url.pathname.slice(scope.pathname.length);
    if (path.startsWith("people/")) event.respondWith(stored(request, PEOPLE_CACHE));
    else if (path.startsWith("assets/")) event.respondWith(stored(request, SHELL_CACHE));
    return;
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(stored(request, FONTS_CACHE, true));
  }
});

/** From the store if it is there; if not, from the network, and kept for next time. */
async function stored(request, name, cors = false) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  // The font list is asked for without CORS, which would store an opaque (and oversized) copy: ask with it.
  const response = await fetch(cors ? new Request(request.url, { mode: "cors", credentials: "omit" }) : request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

/** The page itself: the network's copy whenever there is one, so a new version shows at once; the stored one offline. */
async function fresh(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request.url, ANEW);
    if (response.ok) await cache.put("./", response.clone());
    return response;
  } catch {
    return (await cache.match("./")) ?? Response.error();
  }
}
