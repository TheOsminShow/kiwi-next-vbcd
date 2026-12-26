// uBlock Origin tal como va dentro del navegador, con los cambios de extensiones/cambios/.
// Lo corre pruebas/ublock-navegador.sh, con un Chrome que todavia acepta extensiones MV2. Ese Chrome no tiene lo que agregan los parches de Kiwi NXT (chrome.dns para
// uBlock y el aviso de clases y ID), asi que se simula en una copia. Aqui se prueba la extension;
// el motor se prueba en el telefono.
const { RAIZ, TMP, ok, navegador, terminar, romper } = require('./util.js');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ID = 'bncimfmgabhhplnbdohifclfceoimpjo';
require('child_process').execFileSync('python3', [RAIZ + '/scripts/07-extensiones-incluidas.py', '--sacar', TMP + '/listas']);
const LISTA = `${TMP}/listas/${ID}`;
const CON_MV2 = '--disable-features=PersistentHistograms,SegmentationPlatform,ExtensionManifestV2Unsupported,ExtensionManifestV2Disabled';
// Lo que en Kiwi NXT pone el navegador.
const DNS = `
  const preguntas = self.preguntas = [];
  const resolve = async (nombre, opciones, direccion, id) => {
    preguntas.push({ nombre, opciones, direccion, id });
    if (nombre === 'proxy.sitio.test') throw new Error('net::ERR_DNS_DIRECT_ONLY');
    if (nombre === 'roto.sitio.test') throw new Error('net::ERR_NAME_NOT_RESOLVED');
    const alias = { 'metricas.sitio.test': 'cliente7.rastreador.test', 'fotos.sitio.test': 'red.fotos.test', 'propio.sitio.test': 'otro.sitio.test' }[nombre];
    return { addresses: ['192.0.2.7'], ...(alias ? { canonicalName: alias } : {}) };
  };
  for (const api of new Set([self.chrome, self.browser].filter(Boolean))) {
    Object.defineProperty(api, 'dns', { value: { resolve }, configurable: true });
    const e = api.webRequest.onBeforeRequest;
    if (e.supportsBlockingPromises !== true) Object.defineProperty(e, 'supportsBlockingPromises', { value: true });
  }`;
const NOMBRES = `
  self.avisos = 0;
  self.heliumObserveSelectorTokens = avisar => {
    if (self.vigia) { self.vigia.disconnect(); self.vigia = undefined; }
    if (!avisar) return;
    const dar = nodos => {
      const c = new Set(), i = new Set();
      for (const n of nodos) if (n.nodeType === 1) for (const e of [n, ...n.querySelectorAll('*')]) { e.classList.forEach(x => c.add(x)); if (e.id) i.add(e.id); }
      self.avisos++; avisar([...c], [...i]);
    };
    dar([document.documentElement]);
    self.vigia = new MutationObserver(m => dar(m.flatMap(x => x.type === 'attributes' ? [x.target] : [...x.addedNodes])));
    self.vigia.observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'id'] });
  };`;
const copia = (nombre, { dns, nombres }) => {
  const d = `${TMP}/${nombre}`; fs.cpSync(LISTA, d, { recursive: true });
  if (dns) {
    fs.writeFileSync(d + '/js/simula-dns.js', DNS);
    const h = d + '/background.html'; fs.writeFileSync(h, fs.readFileSync(h, 'utf8').replace(/<script/, '<script src="js/simula-dns.js"></script>\n<script'));
  }
  if (nombres) {
    fs.writeFileSync(d + '/js/simula-nombres.js', NOMBRES);
    const m = JSON.parse(fs.readFileSync(d + '/manifest.json')); m.content_scripts[0].js.unshift('/js/simula-nombres.js');
    fs.writeFileSync(d + '/manifest.json', JSON.stringify(m));
  }
  return d;
};
const pedidos = [];
const srv = http.createServer((q, r) => {
  pedidos.push(q.headers.host.split(':')[0] + q.url);
  if (q.url.startsWith('/x.js')) { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end('window.cargo = (window.cargo || 0) + 1;'); }
  r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  r.end('<!doctype html><title>Sitio</title><p>Hola</p><div class="anuncio-de-prueba" id="fijo">Anuncio</div><iframe src="about:blank" id="marco"></iframe>');
});

(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const puerto = srv.address().port;
  const abrir = async (dir, perfil) => {
    const ctx = await navegador([dir], {}, [CON_MV2, '--host-resolver-rules=MAP *.test 127.0.0.1'], perfil);
    // El panel de uBlock: desde ahi se le habla y se ve su pagina de fondo.
    const panel = await ctx.newPage();
    for (let i = 0; i < 40; i++) { try { await panel.goto(`chrome-extension://${ID}/1p-filters.html`); break; } catch { await panel.waitForTimeout(250); } }
    const listo = await panel.evaluate(async () => {
      const fondo = await new Promise(r => chrome.runtime.getBackgroundPage(r));
      const pedir = m => vAPI.messaging.send('dashboard', m);
      for (let i = 0; i < 100 && !(await vAPI.messaging.send('dashboard', { what: 'readyToFilter' })); i++) await new Promise(r => setTimeout(r, 100));
      await pedir({ what: 'writeUserFilters', enabled: true, trusted: false, content: '||rastreador.test^\n##.anuncio-de-prueba' });
      await pedir({ what: 'reloadAllFilters' });
      return { listo: !!fondo.vAPI.net, disfrazados: fondo.vAPI.net.canUncloakCnames === true, espera: fondo.vAPI.Net.canSuspend() };
    });
    const page = await ctx.newPage(); await page.goto(`http://sitio.test:${puerto}/`);
    const pedir = (nombre) => page.evaluate(async (u) => new Promise(r => { const s = document.createElement('script'); s.src = u; s.onload = () => r(true); s.onerror = () => r(false); document.head.append(s); }), `http://${nombre}:${puerto}/x.js?${Math.random()}`);
    return { ctx, panel, page, listo, pedir };
  };

  // 1. Sin nada simulado: es el Chromium de siempre, y uBlock tiene que funcionar igual que antes.
  let n = await abrir(LISTA, 'normal');
  ok(n.listo.listo && !n.listo.disfrazados && !n.listo.espera, '1) Sin el navegador de Kiwi NXT, uBlock carga y trabaja como siempre');
  ok(!(await n.pedir('rastreador.test')) && await n.pedir('metricas.sitio.test') && await n.pedir('metricas.sitio.test'), '2) Bloquea al rastreador, pero al disfrazado no lo ve');
  const visible = (page, sel) => page.evaluate(s => getComputedStyle(document.querySelector(s)).display !== 'none', sel);
  const agregar = (page) => page.evaluate(async () => { const d = document.createElement('div'); d.className = 'otra anuncio-de-prueba'; d.id = 'nuevo'; d.textContent = 'Anuncio'; document.body.append(d); await new Promise(r => setTimeout(r, 1200)); });
  await agregar(n.page);
  ok(!(await visible(n.page, '#fijo')) && !(await visible(n.page, '#nuevo')), '3) Esconde los anuncios de la página y los que aparecen después');
  // Una pagina que cambia sin parar: uBlock pasa a revisar cada medio segundo y despues vuelve.
  await n.page.evaluate(async () => {
    const caja = document.createElement('div'); document.body.append(caja);
    for (let v = 0; v < 12; v++) { caja.replaceChildren(...Array.from({ length: 1500 }, (_, i) => { const e = document.createElement('i'); e.className = 'c' + v + '-' + i; return e; })); await new Promise(r => setTimeout(r, 60)); }
    const d = document.createElement('div'); d.className = 'anuncio-de-prueba'; d.id = 'tarde'; d.textContent = 'Anuncio'; document.body.append(d);
    await new Promise(r => setTimeout(r, 2500));
  });
  ok(!(await visible(n.page, '#tarde')), '4) En una página que cambia sin parar también los esconde');
  await n.ctx.close();

  // 2. Con lo que pone Kiwi NXT.
  n = await abrir(copia('con-dns', { dns: true, nombres: true }), 'dns');
  ok(n.listo.disfrazados && n.listo.espera, '5) Con el navegador de Kiwi NXT, puede revisar los disfrazados y esperar a tener sus listas');
  // Este Chromium no espera la respuesta: la primera vez pasa, y desde la segunda uBlock ya sabe quien es.
  await n.pedir('metricas.sitio.test');
  ok(!(await n.pedir('metricas.sitio.test')), '6) Descubre que metricas.sitio.test es rastreador.test y lo bloquea');
  for (const s of ['fotos.sitio.test', 'propio.sitio.test', 'proxy.sitio.test', 'roto.sitio.test']) await n.pedir(s);
  ok(await n.pedir('fotos.sitio.test'), '7) Otro servicio disfrazado que no está en las listas sí carga');
  ok(await n.pedir('propio.sitio.test') && await n.pedir('proxy.sitio.test') && await n.pedir('roto.sitio.test'), '8) Tampoco estorba a los del mismo sitio, ni con proxy, ni si el DNS falla');
  const p = await n.panel.evaluate(async () => (await new Promise(r => chrome.runtime.getBackgroundPage(r))).preguntas);
  const de = (x) => p.filter(q => q.nombre === x);
  ok(de('metricas.sitio.test').length === 1 && de('fotos.sitio.test').length === 1, `9) Pregunta una sola vez por cada nombre (${p.length} preguntas)`);
  ok(de('metricas.sitio.test')[0].opciones[0] === 'canonical_name' && de('metricas.sitio.test')[0].direccion.includes('metricas.sitio.test') && /^\d+$/.test(de('metricas.sitio.test')[0].id), '10) Le pasa al navegador la dirección y el número del pedido');
  ok(de('proxy.sitio.test').length === 2, '11) Con proxy no guarda la respuesta: vuelve a preguntar');
  await agregar(n.page);
  ok(!(await visible(n.page, '#fijo')) && !(await visible(n.page, '#nuevo')), '12) Con los nombres que da el navegador también esconde los anuncios');
  // El ajuste de uBlock para apagarlo.
  await n.panel.evaluate(() => vAPI.messaging.send('dashboard', { what: 'userSettings', name: 'cnameUncloakEnabled', value: false }));
  await n.pedir('metricas.sitio.test');
  ok(await n.pedir('metricas.sitio.test'), '13) Se puede apagar en los ajustes de uBlock');
  await n.ctx.close(); srv.close(); terminar('ublock');
})().catch(romper);
