// Mundos artificiais mínimos. Em cada comparação, os dados e a sequência
// aleatória são os mesmos. Muda somente a disponibilidade do turno.
'use strict';
const a=require('node:assert/strict');
require('../servidor/mundo.js');
function caso(seed,mudar,turnos){
 const s=Ilha.criar(seed);
 s.mes=120;
 s.pessoas=s.pessoas.slice(0,3);
 const [x,y,p]=s.pessoas;
 Object.assign(x,{casa:0,par:y.id,vinculo:'casamento',desde:90});
 Object.assign(y,{casa:0,par:x.id,vinculo:'casamento',desde:90});
 Object.assign(p,{casa:2,nascimento:-660,filhos:1});
 x.pais=[p.id];
 Ilha.ligar(x,p,90);Ilha.ligar(x,y,85);
 const m={1:{saude:100},2:{saude:100},3:{saude:100}};
 mudar(s,x,y,p,m);
 const eventos=[];
 Ilha.mes(s,m,null,{turnos,evento:e=>eventos.push(e.tipo)});
 a(!eventos.includes('casamento'));
 a(!eventos.includes('namoro'));
 return s
}
const itens=[
 ['comAjuda',()=>{}],
 ['foraDaRegiao',s=>s.casas[2].continente=1],
 ['antesDos60',(s,x,y,p)=>p.nascimento=-590],
 ['aos75',(s,x,y,p)=>p.nascimento=-790],
 ['maisDependentes',(s,x,y,p)=>{s.pessoas.push({...p,id:4,sexo:'M',nascimento:20,pais:[x.id,y.id],filhos:0,amizades:{},confianca:{}})}],
 ['semExperiencia',(s,x,y,p)=>p.filhos=0],
 ['semVagas',s=>{s.casas[0].abrigo=2;s.casas[2].abrigo=1}],
 ['poucaSaude',(s,x,y,p,m)=>m[3].saude=55],
 ['desconfianca',(s,x,y,p)=>p.confianca[x.id]=-30],
 ['faltaReserva',s=>s.casas[2].inseguranca=.6],
 ['recusa',(s,x)=>x.abertura=0],
 ['casamentoRecente',(s,x,y)=>x.desde=y.desde=119],
 ['filhoRecente',(s,x)=>x.ultimoFilho=110],
 ['parentesco',(s,x,y,p)=>y.pais=[p.id]]
];
const rel={paresPorCenario:512,cenarios:{}};
for(const [nome,alterar]of itens){
 let antes=0,depois=0,diferentes=0;
 for(let i=1;i<=rel.paresPorCenario;i++){
  const u=caso(i,alterar,false),v=caso(i,alterar,true);
  antes+=u.nascimentos;depois+=v.nascimentos;
  if(JSON.stringify(u)!==JSON.stringify(v)){
   a.equal(nome,'comAjuda');a.equal(u.nascimentos,0);a.equal(v.nascimentos,1);diferentes++;
  }
 }
 if(nome==='comAjuda')a(antes>0&&depois>antes&&depois<rel.paresPorCenario);
 else a.equal(diferentes,0);
 if(['recusa','casamentoRecente','filhoRecente','parentesco'].includes(nome))a.equal(depois,0);
 rel.cenarios[nome]={antes,depois,diferentes};
}
console.log(JSON.stringify(rel,null,2));
