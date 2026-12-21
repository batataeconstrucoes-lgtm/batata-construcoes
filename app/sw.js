// Service worker: guarda tudo na primeira abertura para o app funcionar sem internet.
// Ao mudar qualquer arquivo do app, aumente o número em CACHE.
const CACHE = "orc-v1";
const FONTES = "orc-fontes";

const ARQUIVOS = [
  "./",
  "index.html",
  "app.css",
  "manifest.webmanifest",
  "js/main.js",
  "js/util.js",
  "js/db.js",
  "js/seed.js",
  "js/calculo.js",
  "js/fotos.js",
  "js/backup.js",
  "js/pdf-writer.js",
  "js/pdf.js",
  "js/telas/inicio.js",
  "js/telas/orcamento.js",
  "js/telas/item.js",
  "js/telas/previa.js",
  "js/telas/tabela.js",
  "js/telas/config.js",
  // Marca (fica em ../marca/ no site publicado)
  "../marca/tokens.css",
  "../marca/logo-ativo.svg",
  "../marca/icones/favicon.svg",
  "../marca/icones/icon-192.png",
  "../marca/icones/icon-512.png",
  "../marca/icones/maskable-512.png",
  "../marca/icones/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)));
  // Sem skipWaiting automático: o app mostra "Atualizar" e pede para trocar.
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== CACHE && n !== FONTES).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Fontes do Google (importadas por marca/tokens.css): guarda ao usar online; sem internet usa a cópia ou a fonte do sistema.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(
      caches.open(FONTES).then((c) =>
        fetch(req).then((r) => { c.put(req, r.clone()); return r; }).catch(() => c.match(req).then((m) => m || Response.error()))
      )
    );
    return;
  }
  if (url.origin !== location.origin) return;

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).catch(() => {
        if (req.mode === "navigate") return caches.match("index.html");
        return Response.error();
      });
    })
  );
});
