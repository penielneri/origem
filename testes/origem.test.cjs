'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {once} = require('node:events');
const {criar, validar, avancar, estado} = require('../servidor/ilha.js');
const {abrir, guardar, painel} = require('../iniciar.cjs');
const ANO = 86400;

test('Oito fundadores, sete territórios e um único povoado', () => {
  const d = criar();
  const foto = estado(d, 'ativo');
  assert.deepEqual(foto.pessoas.map(p => p.nome),
    ['Lia','Caio','Iara','Rui','Rosa','Bento','Ana','Davi']);
  assert.deepEqual(foto.regioes.map(r => r.moradores), [8,0,0,0,0,0,0]);
  assert.equal(foto.dia, 0);
  assert.equal(foto.vivos, 8);
  assert.equal(foto.fichas.length, 8);
});

test('Quatro estações, 365 dias e um ano idêntico em dois ritmos', () => {
  const d = criar(), copia = structuredClone(d);
  const estacoes = new Set();
  avancar(d, ANO, {dia: mundo => estacoes.add(mundo.ecologia.estacao)});
  for (let i = 0; i < 360; i++) avancar(copia, 240);
  assert.equal(d.dia, 365);
  assert.equal(d.mes, 12);
  assert.equal(estacoes.size, 4);
  assert.deepEqual(validar(copia), validar(d));
});

test('Após 20 anos há 26 moradores e a contagem fecha em cada mês', () => {
  const d = criar();
  for (let i = 0; i < 240; i++) {
    validar(avancar(d, 7200));
    assert.equal(Ilha.vivos(d.mundo).length, 8 + d.mundo.nascimentos - d.mundo.obitos);
    assert.ok(d.mundo.casas.every(c => c.estoque >= 0 && c.estoque <= c.capacidade));
  }
  assert.equal(d.dia, 7300);
  assert.equal(Ilha.vivos(d.mundo).length, 26);
});

test('O diário registra as intervenções sem mudar o resultado', () => {
  const d = criar(), copia = structuredClone(d);
  Observador.suspender(copia);
  for (const tipo of ['furacao', 'pandemia']) {
    for (const x of [d, copia]) {
      assert.equal(Crises.solicitar(x, tipo), true);
      assert.equal(Crises.solicitar(x, tipo), false);
      validar(avancar(x, 7200));
      assert.equal(x.crises.ultima.origem, 'usuario');
    }
    assert.ok(d.cronica.entradas.some(e => e.tipo === tipo));
  }
  assert.equal(copia.cronica.entradas.length, 0);
  const semDiario = ({cronica, ...dados}) => dados;
  assert.deepEqual(semDiario(copia), semDiario(d));
});

test('Uma partida salva volta ao mesmo ponto e uma gravação inválida é recusada', t => {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'cedro-'));
  t.after(() => fs.rmSync(pasta, {recursive:true, force:true}));
  const arquivo = path.join(pasta, 'mundo.json');
  const d = avancar(abrir(arquivo), 14571.5);
  guardar(arquivo, d);
  assert.throws(() => guardar(arquivo, {...d, mes:-1}));
  const salvo = abrir(arquivo);
  assert.deepEqual(salvo, d);
  assert.deepEqual(avancar(salvo, ANO), avancar(d, ANO));
  fs.writeFileSync(arquivo, 'incompleto');
  assert.throws(() => abrir(arquivo));
  assert.equal(fs.readFileSync(arquivo, 'utf8'), 'incompleto');
});

test('O painel limita a leitura ao resumo e aceita uma crise por vez', async t => {
  const d = abrir(null);
  const web = painel(d, null);
  web.listen(0, '127.0.0.1');
  await once(web, 'listening');
  t.after(() => {web.close(); web.closeAllConnections();});
  const raiz = 'http://127.0.0.1:' + web.address().port;
  for (const recurso of ['/', '/mapa.js', '/painel.js', '/estilo.css', '/atlas.webp']) {
    const r = await fetch(raiz + recurso);
    assert.equal(r.status, 200);
    assert.ok((await r.arrayBuffer()).byteLength > 100);
  }
  const foto = await (await fetch(raiz + '/api/estado')).json();
  assert.ok(foto.demo && foto.vivos === 8 && !foto.mentes && !foto.mundo);
  for (const recurso of ['/.partida/cedro.json', '/servidor/ilha.js', '/iniciar.cjs'])
    assert.equal((await fetch(raiz + recurso)).status, 404);
  const pedir = (origin, tipo) => fetch(raiz + '/api/crise', {
    method:'POST',
    headers:{origin,'X-Origem':'painel','Content-Type':'application/json'},
    body:JSON.stringify({tipo,rev:foto.rev})
  }).then(r => r.status);
  assert.equal(await pedir('null','furacao'), 403);
  assert.equal(await pedir(raiz,'invalida'), 400);
  assert.equal(await pedir(raiz,'furacao'), 202);
  assert.equal(await pedir(raiz,'furacao'), 409);
  assert.equal(d.crises.pendente,'furacao');
});

test('Apoio às famílias em 14 cenários com 512 pares cada', () => {
  const resultado = execFileSync(process.execPath, [path.join(__dirname, 'turnos.cjs')]);
  const rel = JSON.parse(resultado);
  assert.equal(rel.paresPorCenario, 512);
  assert.equal(Object.keys(rel.cenarios).length, 14);
});
