// Ficção do ØRIGEM. Sorteio de consequências, sem propagação ou dados clínicos.
(function(g){
'use strict';
const P='pandemia',F='furacao',valido=t=>t===P||t===F;
function iniciar(d){
 if(d.crises===undefined)d.crises={pendente:null,total:0,ultima:null};
 return d.crises
}
function solicitar(d,tipo){
 const c=iniciar(d);
 if(!valido(tipo)||c.pendente||Ilha.vivos(d.mundo).length<(tipo===P?2:1))return false;
 c.pendente=tipo;return true
}
function mes(d,s,op={}){
 const c=iniciar(d);
 // Gerador independente dos sorteios das famílias.
 let x=s.semente^Math.imul(s.mes,0x3f277e1b)^Math.imul(c.total,0x146b9a19);
 const sorte=()=>{
  x=(x+0x9e3779b9)|0;
  let v=Math.imul(x^x>>>16,0x7feb352d);
  v=Math.imul(v^v>>>15,0x846ca68b);
  return ((v^v>>>16)>>>0)/4294967296
 };
 const est=d.ecologia.estacao,origem=c.pendente?'usuario':'natural';
 let tipo=c.pendente;
 const gatilho=sorte(),candidato=sorte()<.5?P:F;
 if(!tipo){
  if(gatilho>[.00005,.00012,.00008,.00015][est]||d.regioes.filter(r=>r.nivel>=3).length<2)return null;
  tipo=candidato
 }
 c.pendente=null;
 const pandemia=tipo===P,grupo=Ilha.vivos(s),antes=grupo.length;
 if(!valido(tipo)||antes<(pandemia?2:1))return null;
 const sabe=(p,k)=>Heranca.sabe(d,p,k);
 if(origem==='natural'&&pandemia&&!grupo.some(p=>sabe(p,'registro')))return null;
 const casa=p=>s.casas[p.casa],terra=p=>casa(p).continente;
 const locais=[...new Set(grupo.map(terra))].sort((a,b)=>a-b);
 const regiao=pandemia?null:locais[Math.floor(sorte()*locais.length)];
 const alvos=grupo.filter(p=>pandemia||terra(p)===regiao);
 const intensidade=Math.round(100*(.12+.69*sorte()+[.02,.14,.07,.17][est]));
 const protegidos=new Set(),fatores={};
 for(const p of alvos)if(sabe(p,pandemia?'conserva':'telhado'))protegidos.add(terra(p));
 for(const i of new Set(alvos.map(terra))){
  const r=d.regioes[i],escasso=r.trilhas.some(t=>t.estoque<t.cap*.25);
  const madeira=r.madeira??[1,1,1,1,0,1,0][i];
  if(!pandemia&&!(madeira>0))protegidos.delete(i);
  const f=g.Parecer?.fator(tipo,est,escasso,protegidos.has(i))??1;
  fatores[i]=Number.isFinite(f)&&f>=.9&&f<=1.1?f:1
 }
 const risco=p=>{
  const i=terra(p),r=d.regioes[i],h=casa(p);
  const estoque=Math.min(1,h.estoque/4);
  const recursos=r.trilhas.reduce((t,v)=>t+v.estoque/v.cap,0)/2;
  const apoio=protegidos.has(i)&&(!pandemia||estoque>0);
  return fatores[i]*Math.max(.18,1+.25*h.desgaste/100-.16*estoque-.16*recursos-.07*r.nivel-(apoio?.26:0))
 };
 const riscos=alvos.map(p=>({p,valor:risco(p),sorte:sorte()}));
 let danos=0,ganhos=0;
 if(!pandemia){
  const afetadas=new Set();
  for(const {p,valor}of riscos){
   const h=casa(p);
   if(afetadas.has(h))continue;
   afetadas.add(h);
   if(sorte()<valor*(.4+intensidade/100)){
    h.desgaste=Math.min(100,h.desgaste+Math.ceil(valor*intensidade*(.3+.7*sorte())));
    h.estoque=Math.floor(h.estoque*(1-valor*intensidade/220)*1e6)/1e6;
    danos++
   }
  }
 }
 const media=riscos.reduce((n,r)=>n+r.valor,0)/riscos.length;
 const perdas=Math.min(antes-1,Math.max(+pandemia,Math.floor(riscos.length*media*intensidade*(pandemia?.004:.0015)+sorte())));
 riscos.sort((a,b)=>a.sorte/a.valor-b.sorte/b.valor||a.p.id-b.p.id);
 const mortos=new Set(riscos.slice(0,perdas).map(r=>r.p.id));
 const nome=pandemia?'pandemia':'furacão';
 for(const p of grupo){
  if(mortos.has(p.id)){
   p.morte=s.mes;p.continente=terra(p);p.amizades={};p.confianca={};s.obitos++;
   const e=Ilha.evento(s,'falecimento',p.nome+' faleceu aos '+Ilha.idade(s,p)+' anos durante '+(pandemia?'a ':'o ')+nome+'.',p.id);
   e.fatos={causa:tipo,origem};op.evento?.(e)
  }else{
   for(const id of Object.keys(p.amizades))if(mortos.has(+id))delete p.amizades[id];
   for(const id of Object.keys(p.confianca))if(mortos.has(+id))delete p.confianca[id]
  }
  if(mortos.has(p.id)||mortos.has(p.par)){
   p.par=p.vinculo=p.desde=null;p.livreEm=p.morte===null?s.mes+12:0
  }
 }
 if(pandemia)for(const {p,valor}of riscos)if(p.morte===null){
  const ganho=()=>.1+Math.round(sorte()*(8+intensidade/5+8*(1-valor)))/10;
  Heranca.vantagem(d,p,ganho(),ganho());ganhos++
 }
 const dados={tipo,origem,mes:s.mes,regiao,antes,depois:antes-perdas,perdas,danos,ganhos,intensidade,fatores};
 c.total++;c.ultima=dados;
 const texto=(pandemia?'Pandemia':'Furacão')+' · '+perdas+' mortes. '+(pandemia?ganhos+' sobreviventes ganharam força e inteligência.':danos+' moradias sofreram danos.');
 const ids=[...mortos].slice(0,8);
 const evento=Ilha.evento(s,tipo,texto,...ids);evento.fatos={...dados};
 op.evento?.(evento);
 g.Observador?.anotar(d,{tipo,texto,regiao,ids,origem});
 return dados
}
function retrato(d){
 const {pendente,total,ultima}=d.crises;
 return {pendente,total,ultima:ultima&&{...ultima,fatores:{...ultima.fatores}}}
}
g.Crises={iniciar,solicitar,mes,retrato};
})(globalThis);
