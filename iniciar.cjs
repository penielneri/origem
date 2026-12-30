// ØRIGEM 01.6.6. O programa escuta apenas a interface local.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const motor = require('./servidor/ilha.js');

const IP = '127.0.0.1';
const PORTA = 3716;
const ARQUIVOS = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/mapa.js', ['mapa.js', 'text/javascript; charset=utf-8']],
  ['/painel.js', ['painel.js', 'text/javascript; charset=utf-8']],
  ['/estilo.css', ['estilo.css', 'text/css; charset=utf-8']],
  ['/atlas.webp', ['atlas.webp', 'image/webp']]
]);

function guardar(arquivo, mundo) {
  if (!arquivo) return;
  const texto = JSON.stringify(motor.validar(mundo));
  const temporario = arquivo + '.tmp';
  fs.writeFileSync(temporario, texto, {mode: 0o600, flush: true});
  fs.renameSync(temporario, arquivo);
}

function abrir(arquivo) {
  if (!arquivo) return motor.criar();
  fs.mkdirSync(path.dirname(arquivo), {recursive: true, mode: 0o700});
  if (fs.existsSync(arquivo)) {
    // Erros de leitura interrompem o início e preservam a partida.
    return motor.validar(JSON.parse(fs.readFileSync(arquivo, 'utf8')));
  }
  const mundo = motor.criar();
  guardar(arquivo, mundo);
  return mundo;
}

function painel(mundo, arquivo) {
  const demo = !arquivo;
  const ritmo = demo ? 240 : 10;
  const modo = () => Ilha.vivos(mundo.mundo).length ? 'ativo' : 'fim';
  const conteudo = new Map([...ARQUIVOS].map(([rota, [nome, tipo]]) =>
    [rota, {tipo, corpo: fs.readFileSync(path.join(__dirname, 'painel', nome))}]));

  return http.createServer(async (req, res) => {
    const {url, method, headers} = req;
    const host = IP + ':' + req.socket.localPort;
    const enviar = (codigo, corpo = '', tipo = 'text/plain; charset=utf-8') => {
      res.writeHead(codigo, {
        'Content-Type': tipo,
        'Cache-Control': 'no-store',
        'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'",
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(corpo);
    };
    if (headers.host !== host) return enviar(403);
    if (method === 'GET') {
      const item = conteudo.get(url);
      if (item) return enviar(200, item.corpo, item.tipo);
      if (url === '/favicon.ico') return enviar(204);
      if (url === '/api/estado') {
        const resumo = {...motor.estado(mundo, modo()), demo, ritmo};
        return enviar(200, JSON.stringify(resumo), 'application/json; charset=utf-8');
      }
      return enviar(404);
    }
    if (method !== 'POST' || url !== '/api/crise') return enviar(405);
    if (headers.origin !== 'http://' + host || headers['x-origem'] !== 'painel' ||
        headers['content-type'] !== 'application/json') return enviar(403);
    let pedido;
    try {
      let texto = '';
      req.setEncoding('utf8');
      for await (const parte of req) {
        texto += parte;
        if (Buffer.byteLength(texto) > 256) return enviar(413);
      }
      pedido = JSON.parse(texto);
    } catch {
      return enviar(400);
    }
    if (!pedido || !['furacao', 'pandemia'].includes(pedido.tipo) ||
        !Number.isSafeInteger(pedido.rev)) return enviar(400);
    if (pedido.rev !== mundo.rev || !Crises.solicitar(mundo, pedido.tipo)) return enviar(409);
    mundo.rev++;
    try {
      guardar(arquivo, mundo);
    } catch {
      mundo.rev--;
      mundo.crises.pendente = null;
      return enviar(500);
    }
    enviar(202);
  });
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== '--demo')) {
    console.error('Use node iniciar.cjs ou node iniciar.cjs --demo');
    process.exit(1);
  }
  const demo = args[0] === '--demo';
  const arquivo = demo ? null : path.join(__dirname, '.partida', 'cedro.json');
  let mundo;
  try {
    mundo = abrir(arquivo);
  } catch (e) {
    console.error('Não foi possível abrir a partida. Confira a pasta .partida e o arquivo cedro.json.', e.message);
    process.exit(1);
  }
  const web = painel(mundo, arquivo);
  web.on('error', e => {
    console.error(e.code === 'EADDRINUSE' ? 'A porta local já está em uso. Verifique se o programa já está aberto.' : e.message);
    process.exit(1);
  });
  web.listen(PORTA, IP, () => {
    console.log('ØRIGEM 01.6.6 · Abra http://' + IP + ':' + PORTA);
    console.log(demo ? 'Demonstração em memória. Um ano a cada seis minutos.' :
      'Salvamento local em .partida/cedro.json. Um ano a cada 2 h e 24 min.');
    console.log('Use Ctrl+C para encerrar.');
    let ultimo = performance.now();
    let salvo = ultimo;
    let ativo = Ilha.vivos(mundo.mundo).length > 0;
    const relogio = setInterval(() => {
      if (!ativo) return;
      const agora = performance.now();
      // O tempo de suspensão do computador não vira anos acumulados.
      const dt = Math.min(2, (agora - ultimo) / 1000);
      ultimo = agora;
      const dia = mundo.dia;
      motor.avancar(mundo, dt * (demo ? 240 : 10));
      ativo = Ilha.vivos(mundo.mundo).length > 0;
      if (mundo.dia !== dia || agora - salvo >= 15000 || !ativo) {
        guardar(arquivo, mundo);
        salvo = agora;
      }
    }, 1000);
    function parar() {
      clearInterval(relogio);
      guardar(arquivo, mundo);
      web.close();
      web.closeAllConnections();
    }
    process.once('SIGINT', parar);
    process.once('SIGTERM', parar);
  });
}

module.exports = {abrir, guardar, painel};
