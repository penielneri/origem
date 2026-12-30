// ØRIGEM 01.6.4. Uma população por espécie e região, sem agentes por animal.
(function(g){
'use strict';
const construcoes=['Sem construções','Abrigos','Cabanas','Casas','Aldeia com oficinas'];
const obraMinima=[0,0,90,480,2400],saberMinimo=[0,0,40,360,1800];
// Nome da espécie seguido, quando há predação simulada, da presa local.
// A primeira espécie de cada trilha indica polinização ou abundância aquática.
// A ordem dentro de cada região é a do censo salvo. Migrar antes de reordenar.
const terras=[
 ['Cedro','Mata e rios','Frutos e mel','Peixes do rio',6,6,{
  inseto:'abelha borboleta grilo formiga libélula',
  rio:'lambari tilápia bagre/lambari traíra/lambari sapo/grilo',
  terra:"capivara coelho tatu/formiga veado lontra/tilápia raposa/coelho cobra-d'água/sapo",
  ave:'pato coruja/coelho bem-te-vi/grilo beija-flor',
  doméstico:'galinha cão gato porco vaca cabra cavalo ovelha'}],
 ['Campos do Oeste','Pradarias e lagoas','Grãos e raízes','Peixes da lagoa',7,6,{
  inseto:'abelha-de-campo gafanhoto cupim joaninha/pulgão pulgão',
  rio:'carpa pacu dourado/pacu rã/gafanhoto',
  terra:'preá ratão-do-banhado cervo javali tatu-bola tamanduá/cupim lobo-guará/preá cascavel/preá',
  ave:'ema seriema/gafanhoto perdiz quero-quero gavião/perdiz'}],
 ['Montanhas do Norte','Taiga e gelo','Bagas e pinhões','Peixes de água fria',5,6,{
  inseto:'mamangava mariposa besouro',
  rio:'truta salmão',
  mar:'bacalhau krill-do-norte foca/bacalhau baleia-jubarte/krill-do-norte orca/foca',
  terra:'alce rena lebre marmota lobo/rena urso-pardo/salmão raposa-do-ártico/lebre',
  ave:'águia/marmota coruja-das-neves/lebre papagaio-do-mar/bacalhau'}],
 ['Floresta do Sudoeste','Selva tropical','Castanhas e frutas','Peixes de várzea',7,7,{
  inseto:'abelha-uruçu cigarra saúva vaga-lume louva-a-deus/cigarra',
  rio:'tambaqui pirarucu/tambaqui piranha jacaré/piranha boto/tambaqui',
  terra:'anta cutia preguiça macaco-prego quati onça-pintada/anta jiboia/cutia sucuri/quati',
  ave:'arara tucano harpia/preguiça papagaio'}],
 ['Dunas do Leste','Deserto e oásis','Tâmaras e cactos','Alimentos do oásis',5,5,{
  inseto:'abelha-solitária escaravelho formiga-do-deserto gafanhoto-do-deserto',
  rio:'peixe-do-deserto',
  terra:'dromedário gazela órix gerbo lagarto/formiga-do-deserto escorpião/escaravelho feneco/gerbo víbora/gerbo',
  ave:'avestruz falcão/lagarto abutre poupa/escaravelho'}],
 ['Porto do Sudeste','Restinga e oceano','Cocos e sementes','Peixes e mariscos',7,6,{
  inseto:'abelha-das-orquídeas borboleta-azul',
  mar:'sardinha anchova atum/sardinha krill baleia-azul/krill golfinho/sardinha tubarão/atum polvo/caranguejo cavalo-marinho camarão ostra mexilhão lagosta caranguejo tartaruga-marinha peixe-boi lula/camarão água-viva siri',
  terra:'lontra-marinha/mexilhão',
  ave:'gaivota/anchova pelicano/anchova garça/camarão flamingo/camarão'}],
 ['Vulcão do Noroeste','Encostas vulcânicas','Tubérculos e figos','Mariscos dos recifes',5,6,{
  inseto:'abelha-carpinteira mosca besouro-rinoceronte',
  mar:'mexilhão-verde peixe-palhaço moreia/peixe-palhaço arraia/mexilhão-verde barracuda/manjuba manjuba ouriço-do-mar estrela-do-mar/mexilhão-verde',
  terra:'iguana lagartixa/mosca morcego cabra-montês rato cobra-coral/lagartixa',
  ave:'corvo andorinha/mosca albatroz/manjuba'}]
].map(([nome,bioma,a,b,x,y,grupos])=>{
 const especies=[],indicador=[];
 for(const tipo in grupos)for(const par of grupos[tipo].split(' ')){
  const [nome,presa]=par.split('/'),k=+(tipo==='mar'||tipo==='rio');
  const grande=/^(baleia|orca)/.test(nome),inseto=tipo==='inseto';
  const cap=grande?32:tipo==='doméstico'?20:inseto?1200:presa?64:k?480:128;
  const taxa=grande?.025:inseto?.4:k?.2:.09;
  indicador[k]??=especies.length;
  especies.push({id:especies.length,nome,tipo,presa,k,cap,taxa,cacadores:[]})
 }
 for(const e of especies)if(e.presa){
  e.presa=especies.findIndex(p=>p.nome===e.presa);
  especies[e.presa].cacadores.push(e)
 }
 return {nome,bioma,recursos:[a,b],reg:[x,y],especies,indicador}
});
function grupos(d,s,trabalho=false){
 const locais=terras.map(()=>({n:0,obra:0,saber:0}));
 for(const p of Ilha.vivos(s)){
  const grupo=locais[s.casas[p.casa].continente??0];
  grupo.n++;
  if(!trabalho)continue;
  const m=d.mentes[p.id];
  // A coleta recente libera tempo para construir. A prática e o
  // conhecimento dos ofícios locais se acumulam enquanto o lugar é habitado.
  if(Ilha.idade(s,p)<18||!m||m.saude<50||m.fome>=70||!m.mem?.some(x=>x.endsWith('+')))continue;
  grupo.autor??=p.id;
  grupo.obra+=p.talento===4?2:1;
  if(m.frutos>=12)grupo.saber+=[2,4,5].includes(p.talento)?2:1
 }
 return locais
}
function iniciar(d){
 if(d.regioes!==undefined)return;
 const locais=grupos(d,d.mundo);
 d.regioes=terras.map(({reg,especies},i)=>({
  trilhas:i===0&&d.ecologia.trilhas?.length===2?d.ecologia.trilhas.map(t=>({...t})):
   reg.map(reg=>({estoque:18,cap:24,reg})),
  fauna:especies.map(e=>Math.round(.65*e.cap)),
  nivel:locais[i].n?1:0,obra:0,saber:0
 }))
}
function fator(d,i,k){
 const t=terras[i],j=t.indicador[k];
 return 1+.04*(t.reg[k]-6)+.14*(d.regioes[i].fauna[j]/t.especies[j].cap-.65)
}
function mes(d,s,op={}){
 const locais=grupos(d,s,true);
 for(const [i,r] of d.regioes.entries()){
  const {especies,nome}=terras[i],{n,obra,saber}=locais[i];
  const alimento=r.trilhas.map(t=>.42+.58*t.estoque/t.cap);
  const clima=[1,1.15,.76,.94][d.ecologia.estacao];
  // Mesmo censo de partida para presas e predadores. Arredondamento
  // probabilístico local independente do gerador de famílias.
  r.fauna=r.fauna.map((q,j)=>{
   if(!q)return 0;
   const e=especies[j];
   let comida=alimento[e.k],perda=.2+q/e.cap;
   if(e.presa!==undefined)comida*=Math.min(1,1.6*r.fauna[e.presa]/especies[e.presa].cap);
   for(const c of e.cacadores)perda+=.08*r.fauna[c.id]/c.cap;
   const crias=q>=2?1.2*comida*clima:0;
   let x=Math.imul(s.mes,709607)^Math.imul(i*100+j,7879)^d.semente;
   x=Math.imul(x^(x>>>16),0x7feb352d);
   return Math.max(0,Math.min(e.cap,Math.floor(q+q*e.taxa*(crias-perda)+(x>>>0)/4294967296)))
  });
  if(!n){r.nivel=r.obra=r.saber=0;continue}
  if(!r.nivel){r.nivel=1;continue}
  if(r.nivel===4)continue;
  r.obra+=obra;r.saber+=saber;
  if(r.obra>=obraMinima[r.nivel+1]&&r.saber>=saberMinimo[r.nivel+1]&&obra&&
     (r.nivel<3||n>=6&&obra>=3)){
   r.nivel++;
   const tipo=['cabanas','casas','oficinas'][r.nivel-2];
   const evento=Ilha.evento(s,'construcao','Em '+nome+', os moradores concluíram as primeiras '+tipo+'.',locais[i].autor);
   op.evento?.(evento)
  }
 }
}
function retrato(d,s){
 const locais=grupos(d,s);
 return d.regioes.map((r,i)=>{
  const {nome,bioma,recursos,especies}=terras[i],moradores=locais[i].n;
  const nivel=moradores?r.nivel||1:0;
  const fauna=especies.map(({nome,tipo},j)=>({nome,quantidade:r.fauna[j],
   tipo:!moradores&&tipo==='doméstico'?'terra':tipo}));
  return {nome,bioma,recursos:[...recursos],trilhas:r.trilhas.map(t=>({...t})),moradores,
   nivel,arquitetura:construcoes[nivel],fauna}
 })
}
function validar(d){
 const lista=(xs,n)=>Array.isArray(xs)&&xs.length===n;
 const inteiro=n=>Number.isSafeInteger(n)&&n>=0;
 if(!lista(d.regioes,7))throw Error('regiões');
 const locais=grupos(d,d.mundo);
 for(const [i,r] of d.regioes.entries()){
  const es=terras[i].especies;
  if(!r||!inteiro(r.nivel)||r.nivel>4||!inteiro(r.obra)||!inteiro(r.saber)||
   r.obra<obraMinima[r.nivel]||r.saber<saberMinimo[r.nivel]||
   (!!locais[i].n!==!!r.nivel)||(!r.nivel&&(r.obra||r.saber)))throw Error('construções');
  if(!lista(r.fauna,es.length))throw Error('fauna');
  for(const [j,q] of r.fauna.entries())if(!inteiro(q)||q>es[j].cap)throw Error('fauna');
  if(!lista(r.trilhas,2))throw Error('trilhas');
  for(const t of r.trilhas)if(!t||!inteiro(t.cap)||t.cap<16||t.cap>120||
   !Number.isFinite(t.estoque)||t.estoque<0||t.estoque>t.cap||!Number.isFinite(t.reg)||t.reg<0)throw Error('trilha')
 }
}
g.Natureza={iniciar,fator,mes,retrato,validar};
})(globalThis);
