/// <reference lib="WebWorker" />

// Side-effect import: keeps the webmanifest asset in the client graph, since
// Document's identical import only reaches the SSR build (start mode hydrates
// without Document), and the prerendered index.html links to the emitted URL.
import '../manifest.json?url';

declare const self: ServiceWorkerGlobalScope;

const SW_CACHE_NAME = APP_VERSION;

const precache = async () => {
  const cache = await caches.open(SW_CACHE_NAME);
  const manifestUrl = new URL('precache-manifest.json', self.registration.scope);
  const manifest = await fetch(manifestUrl, { cache: 'reload' });
  if (!manifest.ok) {
    throw new Error(`precache manifest fetch failed: ${manifest.status}`);
  }
  const parsed: unknown = await manifest.json();
  if (!Array.isArray(parsed)) {
    throw new TypeError(`precache manifest is not a string array: ${manifestUrl.href}`);
  }
  const files: string[] = [];
  for (const file of parsed) {
    if (typeof file !== 'string') {
      throw new TypeError(`non-string file in precache manifest: ${manifestUrl.href}`);
    }
    files.push(file);
  }
  return cache.addAll(files);
};

const upgrade = async () => {
  const keys = await caches.keys();

  return Promise.all(
    keys.map(async name => {
      if (name !== SW_CACHE_NAME) {
        return caches.delete(name);
      }
      // oxlint-disable-next-line unicorn/no-useless-undefined
      return undefined;
    })
  );
};

const cacheFirst = async (request: Request) => {
  const cache = await caches.open(SW_CACHE_NAME);
  // ignoreVary: hosts stamp static responses with `Vary: Origin`, which makes
  // same-origin page fetches miss against the header-free install fetches.
  const response = await cache.match(request, { ignoreVary: true });

  if (response) {
    console.info('(cache) hit', request, response);
    return response;
  }

  console.warn('(cache) miss, fetching', request, response, await cache.keys());
  const result = await fetch(request);

  if (result.ok) {
    await cache.put(request, result.clone());
  }
  return result;
};

// Answers the bare-scope navigation and /calculator/index.html from one
// precached cache entry; a direct index.html navigation redirects to the
// scope URL, which the app can actually route.
const navigationResponse = (request: Request): Response | Promise<Response> => {
  const url = new URL(request.url);

  if (url.pathname.endsWith('/index.html')) {
    url.pathname = url.pathname.slice(0, -'index.html'.length);
    return Response.redirect(url.href);
  }

  if (url.pathname.endsWith('/')) {
    url.pathname += 'index.html';
    return cacheFirst(new Request(url));
  }

  return cacheFirst(request);
};

self.addEventListener('install', (event: ExtendableEvent) => {
  void self.skipWaiting();
  event.waitUntil(precache());
});

self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(upgrade());
});

self.addEventListener('fetch', (event: FetchEvent) => {
  event.respondWith(event.request.mode === 'navigate' ? navigationResponse(event.request) : cacheFirst(event.request));
});
