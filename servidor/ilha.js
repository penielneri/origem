// ØRIGEM 01.6.6. Partidas fictícias criadas inteiramente pelo motor.
'use strict';
require('./mundo.js');
require('./natureza.js');
require('./heranca.js');
require('./parecer.js');
require('./cronica.js');
require('./crises.js');
require('./aprender.js');
require('./retrato.js');
const A=Aprender,I=Ilha;
const valido=x=>[0,1,5,10].includes(x);
const inteiro=x=>Number.isSafeInteger(x)&&x>=0;
const faixa=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const objeto=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const id=k=>inteiro(+k)&&+k>0&&String(+k)===k;
function validarAmbiente(d){
 const e=d.ecologia;
 if(!e||e.estacao!==Math.floor((d.mes%12)/3)||Object.hasOwn(e,'trilhas'))throw Error('ecologia');
 if(d.geracoes!==1)throw Error('gerações');
 if(d.familias!==1)throw Error('famílias');
 if(d.ritmo!==10||d.ultimoRitmo!==10)throw Error('relógio automático');
 Natureza.validar(d);
 Heranca.validar(d);Observador.validar(d);
 const x=d.crises;
 if(!inteiro(x?.total)||![null,'pandemia','furacao'].includes(x.pendente)||
    (x.total===0?x.ultima!==null:!['pandemia','furacao'].includes(x.ultima?.tipo)||x.ultima.mes>d.mes||
     x.ultima.antes-x.ultima.perdas!==x.ultima.depois))throw Error('crises');
 const casas=d.mundo.casas;
 if(!Array.isArray(casas)||casas.length!==8)throw Error('casas');
 for(const c of casas){
  if(!c||!inteiro(c.continente)||c.continente>6||![12,18].includes(c.capacidade)||!faixa(c.estoque,0,c.capacidade)||
     !faixa(c.desgaste,0,100)||(c.inseguranca!==undefined&&!faixa(c.inseguranca,0,1))||!inteiro(c.abrigo)||c.abrigo===0)throw Error('casa')
 }
}
function conferir(d,ed){
 if(d?.ed!==ed||!inteiro(d.mes)||d.semente!==42||!Number.isFinite(d.seg)||d.seg<0||d.seg>=7200||
    !inteiro(d.inicio)||d.inicio===0)throw Error('partida');
 if(!inteiro(d.inicioAprendizado)||d.inicioAprendizado>d.dia||!inteiro(d.dia)||d.dia!==A.dias(d)||
    !objeto(d.mentes))throw Error('continuidade');
 if(!valido(d.ritmo)||![1,5,10].includes(d.ultimoRitmo)||!inteiro(d.rev))throw Error('ritmo');
 const s=d.mundo;
 if(!s||s.versao!==1||s.semente!==d.semente||s.mes!==d.mes||!inteiro(s.rng)||s.rng>4294967295||
    !Array.isArray(s.pessoas)||!Array.isArray(s.eventos)||!s.eventos.length||s.eventos.length>96||
    !inteiro(s.obitos)||!inteiro(s.nascimentos)||!inteiro(s.casamentos)||s.proximo!==9+s.nascimentos)throw Error('mundo');
 if(ed===16)validarAmbiente(d);
 const todos=new Set(),vivos=new Set();
 for(const p of s.pessoas){
  if(!p||!inteiro(p.id)||!p.id||p.id>=s.proximo||todos.has(p.id)||!inteiro(p.casa)||p.casa>7||
     !Array.isArray(p.pais)||!objeto(p.amizades))throw Error('pessoa');
  todos.add(p.id);
  if(p.morte===null)vivos.add(p.id);
  if(ed===16){
   if(p.continente!==undefined&&(!inteiro(p.continente)||p.continente>6))throw Error('regiao');
   if(!objeto(p.confianca)||Object.keys(p.confianca).length>12)throw Error('confianca');
   for(const k in p.confianca){
    if(!id(k)||+k>=s.proximo||+k===p.id||!faixa(p.confianca[k],-50,50))throw Error('confianca')
   }
  }
 }
 if(ed===16){
  const indice=new Map(s.pessoas.map(p=>[p.id,p]));
  for(const p of s.pessoas)if(vivos.has(p.id)){
   if(p.pais.some(k=>!indice.has(k)||k>=p.id))throw Error('filiação');
   if(p.par!==null){
    const q=indice.get(p.par);
    if(!q||!vivos.has(q.id)||q.par!==p.id||q.vinculo!==p.vinculo||
       !['namoro','casamento'].includes(p.vinculo)||p.sexo===q.sexo||
       I.idade(s,p)<18||I.idade(s,q)<18||I.parentes(p,q,indice))throw Error('união inválida')
   }
  }
 }
 if(vivos.size!==8+s.nascimentos-s.obitos)throw Error('moradores');
 if(ed===16&&Object.keys(d.mentes).length!==vivos.size)throw Error('mentes');
 for(const k in d.mentes){
  const m=d.mentes[k];
  if(!id(k)||!vivos.has(+k)||!m||!Array.isArray(m.mem)||m.mem.length>8||!Array.isArray(m.erros)||
     m.erros.length!==4||!m.erros.every(Number.isFinite)||!inteiro(m.buscas)||!inteiro(m.frutos)||
     m.frutos>m.buscas||!objeto(m.fontes)||!faixa(m.fome,0,100)||!faixa(m.sede,0,100)||
     !faixa(m.cansaco,0,100))throw Error('memoria');
  if(ed===16&&(!faixa(m.saude,0,100)||!faixa(m.bolsa,0,2)||!inteiro(m.diasFome)))throw Error('saude')
 }
 return d
}
const validar=d=>conferir(d,16);


function criar() {
 const d = {
  ed:16, mes:0, dia:0, seg:0, ritmo:10, ultimoRitmo:10, semente:42, rev:0,
  inicio:Date.now(), inicioAprendizado:0, anterior:null, mentes:{},
  ecologia:{estacao:0,trilhas:Array.from({length:2},()=>({estoque:18,cap:24,reg:6}))},
  familias:1, geracoes:1, mundo:I.criar(42)
 };
 for(const p of d.mundo.pessoas)d.mentes[p.id]=A.criar(p.id,d.semente);
 Natureza.iniciar(d);
 delete d.ecologia.trilhas;
 Observador.iniciar(d);
 Heranca.iniciar(d);
 Crises.iniciar(d);
 return validar(d);
}

function avancar(d, segundos, op) {
 A.passar(d, d.mundo, segundos, op);
 return d;
}

function estado(d, modo) {
 return retrato(d,d.mundo,Date.now(),modo,0,d.anterior);
}

module.exports={criar,validar,avancar,estado};
