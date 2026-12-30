// O sentinela vive em Cedro, fora da contagem de famílias e do consumo de recursos.
(function(g){
'use strict';
const pausas=new WeakSet();
function iniciar(d){d.cronica??={v:1,entradas:[]}}
function anotar(d,{tipo,texto,ids=[],regiao=null,origem='natural'}){
 if(pausas.has(d)||!d.cronica)return;
 const lista=d.cronica.entradas;
 lista.unshift({mes:d.mundo.mes,regiao,origem,tipo,texto,ids:ids.slice(0,8)});
 if(lista.length>96)lista.pop()
}
function mes(d,s){
 if(pausas.has(d))return;
 for(const e of s.eventos){
  if(e.mes!==s.mes)break;
  if(!['casamento','migracao','construcao','nascimento','expansao'].includes(e.tipo))continue;
  const p=s.pessoas.find(p=>p.id===e.ids[0]);
  anotar(d,{...e,regiao:p?s.casas[p.casa].continente:null})
 }
}
function validar(d){
 const c=d.cronica;
 if(c?.v!==1||!Array.isArray(c.entradas)||c.entradas.length>96)throw Error('diário');
 let mes=d.mes;
 for(const e of c.entradas){
  if(!(Number.isSafeInteger(e.mes)&&e.mes>=0&&e.mes<=mes&&
    (e.regiao===null||(Number.isInteger(e.regiao)&&e.regiao>=0&&e.regiao<7))&&
    ['natural','usuario'].includes(e.origem)&&typeof e.tipo==='string'&&typeof e.texto==='string'&&
    Array.isArray(e.ids)&&e.ids.length<=8&&e.ids.every(n=>Number.isSafeInteger(n)&&n>0)))throw Error('entrada do diário');
  mes=e.mes
 }
}
function retrato(d){
 return {nome:'Observador',local:'Cedro',entradas:d.cronica.entradas.map(e=>({...e,ids:e.ids.slice()}))}
}
g.Observador={iniciar,anotar,mes,retrato,validar,suspender:d=>pausas.add(d)};
})(globalThis);
