/* Espa\u00e7os de F\u00e1tima \u00b7 aplicativo instal\u00e1vel \u00b7 service worker
   VERSAO, CASCA_EXTRA e EXTERNOS s\u00e3o trocados pelo build_app.py a cada montagem (apaga o cache antigo). */
var VERSAO = 'e153be6800';
var CASCA = 'espacos-casca-' + VERSAO;
var APOIO = 'espacos-apoio-v1';
var TETO_APOIO = 80;
var ARQUIVOS_CASCA = ['./', 'manifest.webmanifest', 'icones/icone-192.png', 'icones/icone-512.png'].concat([]);
var EXTERNOS = ["https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js", "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,500;6..72,600&display=swap"];            // maquete 3D (three.js) e folha das letras: sem eles a tela n\u00e3o desenha
var HOSTS_GUARDAR = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CASCA).then(function (c) { return c.addAll(ARQUIVOS_CASCA); }).then(function () {
    return caches.open(APOIO).then(function (c) {
      return Promise.all(EXTERNOS.map(function (u) {
        return c.match(u).then(function (g) { return g || fetch(u, { mode: 'cors' }).then(function (r) { if (r && r.ok) return c.put(u, r); }); }).catch(function () { });
      }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) {
      if (k.indexOf('espacos-casca-') === 0 && k !== CASCA) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

function aparar(nome, teto) {
  caches.open(nome).then(function (c) {
    c.keys().then(function (ks) {
      for (var i = 0; i < ks.length - teto; i++) c.delete(ks[i]);
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;            // servidor (POST) passa direto, sempre pela rede: reserva nunca vem de c\u00f3pia guardada
  var url = new URL(req.url);

  // A tela: rede primeiro (vers\u00e3o nova chega na hora); sem internet, a \u00faltima guardada.
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(function (r) {
      var copia = r.clone();
      if (r.ok) caches.open(CASCA).then(function (c) { c.put('./', copia); });
      return r;
    }).catch(function () { return caches.match('./'); }));
    return;
  }

  // Arquivos do pr\u00f3prio aplicativo (\u00edcones, manifesto, demonstra\u00e7\u00e3o): guardado primeiro; o que faltar entra na guarda.
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(req).then(function (g) {
      return g || fetch(req).then(function (r) {
        if (r && r.ok) { var copia = r.clone(); caches.open(CASCA).then(function (c) { c.put(req, copia); }); }
        return r;
      });
    }));
    return;
  }

  // Letras e maquete 3D: guardado primeiro, renova por tr\u00e1s.
  if (HOSTS_GUARDAR.indexOf(url.hostname) !== -1) {
    e.respondWith(caches.open(APOIO).then(function (c) {
      return c.match(req, { ignoreVary: true }).then(function (g) {
        var rede = fetch(req).then(function (r) {
          if (r && (r.ok || r.type === 'opaque')) { c.put(req, r.clone()); aparar(APOIO, TETO_APOIO); }
          return r;
        }).catch(function () { return g; });
        return g || rede;
      });
    }));
  }
  // Todo o resto: rede, sem guardar.
});
