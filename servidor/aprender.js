/* Aprendizado individual da 00.10. Dados por ID, sem alterar o sorteio
   da família. O gerador do ambiente e a avaliação ficam fora da escolha. */
(function(g){
'use strict';
const nomes=['Últimas visitas','Aspecto do céu','Nível do rio','Céu e rio juntos'];
function sorte(seed,dia,i,k){
 let x=seed^Math.imul(dia+1,0x9e3779b1)^Math.imul(i+1,0x85ebca6b)^Math.imul(k+1,0xc2b2ae35);
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296
}
function ambiente(seed,dia){
 const r=k=>sorte(seed,Math.floor((dia-1)/420),2,k+20),d=(dia-1)%420+1;
 const neblina=sorte(seed,dia,3,7)<.5,alto=sorte(seed,dia,3,8)<.5;
 const troca=d<=60?false:d<=120?true:d<=210?((r(1)<.5?neblina:alto)!==(r(2)<.5)):((alto!==neblina)!==(r(3)<.5));
 return {neblina,alto,rica:d>360?null:+((r(0)>=.5)!==troca)}
}
function criar(id,semente=42,bebe=false){
 const r=k=>sorte(semente,0,id,k+40);
 const m={fome:id===1?54:id===2?64:45+Math.floor(25*r(0)),sede:id===1?26:id===2?13:Math.floor(34*r(1)),
 cansaco:id===1?11:id===2?23:Math.floor(30*r(2)),curiosidade:id===1?.24:id===2?.12:.12+.12*r(3),
 erros:[0,0,0,0],fontes:{},buscas:0,frutos:0,mem:[],saude:100,bolsa:0,diasFome:0};
 if(bebe)m.fome=m.sede=m.cansaco=0;
 return m
}
const limitar=x=>Math.max(0,Math.min(100,x));
function prever(seq){
 let f=.5,t=1;
 for(let j=seq.length-1,w=1;j>=0;j--,w*=.8){f+=w*seq[j];t+=w}
 return f/t
}
function decidir(p,n,a,u,v){
 const agua=p.sede>=82||p.sede>=51&&p.fome<34;
 const sono=p.cansaco>=78||p.cansaco>=45&&p.fome<34;
 if(agua||sono)return {acao:agua&&(!sono||p.sede>=p.cansaco)?'água':'descanso'};
 const fontes=[0,1+Number(n),3+Number(a),5+2*n+Number(a)].map(k=>p.fontes[k]||[[],[]]);
 const linhas=fontes.map(f=>f.map(prever)),min=Math.min(...p.erros);
 const pesos=p.erros.map((erro,i)=>Math.exp(-3.7*(erro-min))*(i===0?1.35:i===3?.85:1));
 const soma=pesos.reduce((x,y)=>x+y,0);
 const media=k=>linhas.reduce((t,l,i)=>t+l[k]*pesos[i],0)/soma;
 const A=media(0),B=media(1),empate=Math.abs(A-B)<1e-9;
 const melhor=empate?+(v>=.5):+(A<B);
 const k=!empate&&u<p.curiosidade*(1-.65*p.fome/100)?1-melhor:melhor;
 return {acao:'AB'[k],k,linhas,estimativas:[A,B].map(x=>Math.round(100*x)),peso:nomes[pesos.indexOf(Math.max(...pesos))]}
}
// A riqueza e o estoque determinam o resultado, nunca a escolha do morador.
const sazonal=[1.1,1.25,.7,1];
const produtores=new Set([0,1,3,6]); // horta, pesca, apicultura e pão, ambos os sexos
const porcao=x=>Math.round(x*1e6)/1e6;
// Um só fechamento por dia de Cedro. Dentro dele cada povoação tem uma
// manhã de procura, uma tarde de cultivo e uma noite de sono. A latitude
// e a inclinação são as mesmas do mapa. A longitude desloca o horário local.
const x=[705,240,1125,420,1300,1200,380];
const lat=[530,496,194,844,550,847,200].map(y=>Math.tan((.5-y/1024)*Math.PI));
function luz(dia,i){
 const decl=.13*Math.PI*Math.sin(2*Math.PI*(dia-80)/365);
 return 24/Math.PI*Math.acos(-lat[i]*Math.tan(decl))
}
function rotina(d,i){
 const dias=(d.mes*7200+d.seg)*365/86400;
 const t=dias+(x[i]-705)/1536,hora=24*(t-Math.floor(t));
 const janela=luz(Math.floor(dias),i)/2;
 const turno=hora<12-janela?'madrugada':hora<12?'manhã':hora<12+janela?'tarde':'noite';
 return {hora,turno}
}
function coletar(d,item,e,bal){
 const {id,m,p,anos}=item, n=e.neblina, a=e.alto;
 // Canais antigos mantêm a codificação id-1. A ordem usa o ID real no canal 19.
 const r=k=>sorte(d.semente,d.dia,id-1,k);
 // Antes de uma saída que levaria a sede ao nível crítico, bebe em vez de coletar.
 const {acao,k,linhas,peso,estimativas}=m.sede+18>=95?
   {acao:'água'}:decidir(m,n,a,r(0),r(1));
 let sucesso=null;
 if(linhas){
  const t=d.regioes[item.casa.continente].trilhas[k];
  const base=e.rica===null?.5:k===e.rica?.8:.2;
  const chance=base*(.75+.25*m.saude/100)*Math.min(1,t.estoque/2);
  sucesso=t.estoque>=1&&r(3)<chance;
  if(sucesso){
   const rendimento=anos>=18&&produtores.has(p.talento)&&m.saude>=65?1.5:1;
   const colhido=Math.min(rendimento,t.estoque);
   t.estoque=porcao(t.estoque-colhido);
   // Uma sobra que não cabe na bolsa fica na mesa da casa até a guarda de hoje.
   const soma=porcao(m.bolsa+colhido);
   m.bolsa=Math.min(2,soma);
   item.sobra=porcao(soma-m.bolsa);
   if(bal)bal.colhido[k]+=colhido;
  }
  const chaves=[0,1+Number(n),3+Number(a),5+2*n+Number(a)];
  for(let j=0;j<4;j++){
   const seq=(m.fontes[chaves[j]]??=[[],[]])[k],erro=linhas[j][k]-Number(sucesso);
   m.erros[j]=.95*m.erros[j]+erro*erro;
   seq.push(+sucesso);if(seq.length>8)seq.shift()
  }
  m.buscas++;m.frutos+=+sucesso;
  m.mem.push(acao+(sucesso?'+':'-'));if(m.mem.length>8)m.mem.shift()
 }
 m.fome=limitar(m.fome+12);
 m.sede=limitar(m.sede+(linhas?18:12)-(acao==='água'?94:0));
 m.cansaco=limitar(m.cansaco+(linhas?15:6)-(acao==='descanso'?88:0));
 m.ultima={acao,sucesso,peso:peso||null,estimativas:estimativas||null,neblina:n,alto:a}
}
function retirar(obj,chave,quanto){
 const q=Math.min(obj[chave],quanto);
 obj[chave]=porcao(obj[chave]-q);
 return q
}
function comer(m,q){m.fome=limitar(porcao(m.fome-41*q))}
// Até três canteiros, quatro após ampliar a casa e aprender a guardar a colheita. Quem trabalhou na trilha pode também cuidar
// de um canteiro, se ainda tiver energia. Produção líquida e custo aparecem no balanço.
function horta(grupo,estacao,bal,op,turnos,d){
 const ocupados=Array(8).fill(0);
 for(const {id,p,m,anos,casa} of grupo){
  if(anos<18||m.saude<40||m.cansaco>=78||m.sede>=82||ocupados[p.casa]>=(casa.abrigo>4&&Heranca.sabe(d,p,'conserva')?4:3)||
     casa.estoque>=casa.capacidade)continue;
  // Quando a despensa tem menos de uma porção, quem buscou água
  // de manhã também pode irrigar à tarde e paga o mesmo esforço.
  if(!['A','B'].includes(m.ultima.acao)&&!(m.ultima.acao==='água'&&casa.estoque<1))continue;
  // O segundo e o terceiro trabalhador podem dividir a irrigação e o
  // preparo do solo. Trabalho extra exige energia, tempo e espaço livre.
  const equipe=op.equipe!==false&&ocupados[p.casa]>0&&m.cansaco<68&&m.sede<72;
  const rendimento=((p.talento===0?.35:.20)+(equipe?.35:0))*sazonal[estacao]*
     turnos[casa.continente].cultivo*m.saude/100;
  const q=porcao(Math.min(casa.capacidade-casa.estoque,rendimento));
  if(q<=0)continue;
  ocupados[p.casa]++;
  m.cansaco=limitar(m.cansaco+(equipe?10:5));
  casa.estoque=porcao(casa.estoque+q);
  if(bal){bal.entrada+=q;bal.horta+=q}
  op.horta?.(id,p.casa,q)
 }
}
// O pequeno depende da sua refeição inteira. Dos 4 aos 17, só se pede
// um complemento quando a coleta, a refeição e a partilha não bastaram.
function cuidado(i,indice,moradores,filhos,bal,op){
 const {casa,p,m,anos}=i,pequeno=anos<4,alvo=pequeno?.4:.5;
 let falta=alvo;
 const tirar=(obj,k,maximo=falta)=>{
  const q=retirar(obj,k,Math.min(maximo,falta));
  falta=porcao(falta-q);
  return q
 };
 for(const id of p.pais){
  const adulto=indice.get(id);
  if(adulto&&adulto.casa.continente===casa.continente&&(pequeno||adulto.m.fome<50))tirar(adulto.m,'bolsa');
  if(falta<=0)break
 }
 if(falta>0)tirar(casa,'estoque');
 if(falta>0){
  for(const outro of moradores[p.casa]){
   // Um aprendiz bem alimentado também pode dividir o que trouxe
   // com um pequeno da sua casa, sem comprometer a própria refeição.
   if(outro.anos<18?(!pequeno||outro.anos<12||outro.m.fome>=25):outro.m.fome>=70)continue;
   tirar(outro.m,'bolsa');
   if(!falta)break
  }
 }
 if(op.partilha!==false&&op.ajudaAtiva!==false&&falta>0){
  // Na ausência de adulto residente, só um dos pais ou irmão adulto
  // pode levar o pedido à própria rede. Não se consultam desconhecidos.
  const responsaveis=moradores[p.casa].filter(x=>x.anos>=18);
  if(!responsaveis.length){
   const familia=new Set(p.pais);
   for(const k of p.pais)for(const id of filhos.get(k)||[])familia.add(id);
   for(const id of familia){
    const x=indice.get(id);
    if(x&&x.anos>=18&&x.casa.continente===casa.continente)responsaveis.push(x)
   }
   responsaveis.sort((a,b)=>a.ordem-b.ordem)
  }
  for(const responsavel of responsaveis){
   const a=responsavel.p;
   const rede=new Set([a.id,...a.pais]);
   for(const k in a.amizades)if(a.amizades[k]>=38)rede.add(+k);
   for(const k in a.confianca)if(a.confianca[k]>=10)rede.add(+k);
   const doadores=[];
   for(const k of rede){
    const outro=indice.get(k);
    if(outro&&outro.anos>=18&&outro.casa!==casa&&outro.casa.continente===casa.continente&&outro.m.fome<50)
      doadores.push(outro)
   }
   doadores.sort((x,y)=>(a.confianca[y.id]||0)-(a.confianca[x.id]||0)||x.ordem-y.ordem);
   for(const outro of doadores){
    // Só a sobra da reserva local pode sair, sem antecipar a coleta de amanhã.
    const excesso=porcao(outro.casa.estoque-.4*moradores[outro.p.casa].length);
    if(excesso<=0)continue;
    const q=tirar(outro.casa,'estoque',excesso);
    if(q>0)op.ajuda?.(outro.id,a.id,p.id,q);
    if(!falta)break
   }
   if(!falta)break
  }
 }
 const recebido=porcao(alvo-falta);
 if(pequeno){
  m.saude=limitar(porcao(m.saude+(falta?-3*falta/.4:2)));
  m.diasFome=falta?m.diasFome+1:0;
 }else comer(m,recebido);
 if(bal)bal.consumo+=recebido;
 if(pequeno)op.cuidado?.(p.id,recebido);
 else op.complemento?.(p.id,recebido)
}
function dependente(i,indice,bal){
 const {m,p,anos,casa}=i;
 if(anos<4||anos>=12||m.fome<50)return;
 const necessario=1;
 let q=0;
 for(const id of p.pais){
  const adulto=indice.get(id);
  if(adulto&&adulto.casa.continente===casa.continente)q=porcao(q+retirar(adulto.m,'bolsa',porcao(necessario-q)));
  if(q>=necessario)break
 }
 q=porcao(q+retirar(casa,'estoque',porcao(necessario-q)));
 comer(m,q);
 if(bal)bal.consumo+=q
}
// Só familiares de primeiro grau, irmãos, parceiro e contatos conhecidos
// podem sinalizar necessidade ao doador. O observador não é uma fonte de dados.
function repartir(i,s,indice,filhos,lotacao,op,bal){
 const {m,p,casa,id}=i;
 if(i.anos<4)return;
 const reserva=casa.estoque>lotacao[p.casa]*2;
 if(m.bolsa+(reserva?casa.estoque:0)<1)return;
 let receptor=null,prioridade=-Infinity;
 function ouvir(k){
  const outro=indice.get(k);
  if(!outro||k===id||outro.casa.continente!==casa.continente||outro.anos<4||outro.m.fome<70)return;
  const confianca=p.confianca[k]||0;
  if(!receptor||outro.m.fome>receptor.m.fome||
    (outro.m.fome===receptor.m.fome&&(confianca>prioridade||
     (confianca===prioridade&&outro.ordem<receptor.ordem)))){
   receptor=outro;prioridade=confianca
  }
 }
 if(p.par)ouvir(p.par);
 for(const k of p.pais){
  ouvir(k);const irmaos=filhos.get(k);if(irmaos)for(const j of irmaos)ouvir(j);
 }
 const crias=filhos.get(id);if(crias)for(const k of crias)ouvir(k);
 for(const k in p.amizades)if(p.amizades[k]>=38)ouvir(+k);
 for(const k in p.confianca)if(p.confianca[k]>=10)ouvir(+k);
 if(!receptor)return;
 const daBolsa=retirar(m,'bolsa',1);
 if(daBolsa<1)retirar(casa,'estoque',porcao(1-daBolsa));
 const q=receptor.p,antes=receptor.m.fome;
 receptor.m.fome=porcao(antes-35);
 q.confianca[id]=Math.min(50,(q.confianca[id]||0)+6);
 Ilha.podarConfianca(q);
 Ilha.ligar(p,q,(p.amizades[q.id]||0)+3);
 if(bal)bal.consumo++;
 op.partilhaFeita?.(id,q.id,antes);
 if(antes>=85){
  const e=Ilha.evento(s,'partilha',p.nome+' repartiu alimento com '+q.nome+'.',id,q.id);
  e.fatos={motivo:'fome_critica',porcao:1};
  op.evento?.(e)
 }
}
function dia(d,s,op){
 ++d.dia;
 const vivos=Ilha.vivos(s),eco=d.ecologia;
 const bal=op.dia?{inicial:0,entrada:0,horta:0,disponivel:[0,0],colhido:[0,0],consumo:0,perdas:0}:null;
 eco.estacao=Math.floor((d.mes%12)/3);
 const turnos=d.regioes.map((regiao,i)=>{
  const e=ambiente(d.semente^Math.imul(i,0x9e3779b1),d.dia);
  const claro=luz(d.dia-1,i);
  const fatores=[Natureza.fator(d,i,0),Natureza.fator(d,i,1)];
  for(let k=0;k<2;k++){
   const t=regiao.trilhas[k],anterior=t.estoque;
   const fator=e.rica===null?1:e.rica===k?1.25:.75;
   // Área alcançável a pé em uma saída. O vale central tem quatro
   // setores de coleta. A taxa anterior referia-se ao mundo inteiro.
   const area=i?0.2:0.8;
   t.estoque=Math.min(t.cap,porcao(anterior+area*t.reg*sazonal[eco.estacao]*fator*fatores[k]));
   if(bal){
    bal.inicial+=anterior;bal.entrada+=t.estoque-anterior;bal.disponivel[k]+=t.estoque
   }
  }
  return {e,cultivo:fatores[0]*Math.min(1.1,claro/12),sono:Math.min(10,24-claro)}
 });
 const indice=new Map(),filhos=new Map(),grupo=[],lotacao=Array(8).fill(0);
 const moradores=Array.from({length:8},()=>[]);
 const ampliar=Array(8).fill(false),conservar=Array(8).fill(false);
 for(const p of vivos){
  const id=p.id,anos=Ilha.idade(s,p),c=p.casa,m=d.mentes[id];
  const i={id,p,m,anos,casa:s.casas[c],ordem:sorte(d.semente,d.dia,id,19),sobra:0};
  grupo.push(i);indice.set(id,i);lotacao[c]++;
  if(bal)bal.inicial+=m.bolsa;
  for(const pai of p.pais){
   if(!filhos.has(pai))filhos.set(pai,[]);
   filhos.get(pai).push(id)
  }
  if(anos>=18&&m.saude>=65){
   if(p.talento===2||p.talento===4)ampliar[c]=true;
   if(p.talento===2||p.talento===5||
     (d.ecologia.estacao>=2&&i.casa.estoque>i.casa.capacidade*.8&&Heranca.sabe(d,p,'conserva')))conservar[c]=true
  }
 }
 for(let c=0;c<8;c++){
  const casa=s.casas[c];
  if(bal)bal.inicial+=casa.estoque;
  casa.capacidade=ampliar[c]?18:12;
  if(casa.estoque>casa.capacidade){
   if(bal)bal.perdas+=casa.estoque-casa.capacidade;
   casa.estoque=casa.capacidade
  }
 }
 grupo.sort((a,b)=>a.ordem-b.ordem||a.id-b.id);
 for(const i of grupo){
  moradores[i.p.casa].push(i);
  if(i.anos>=4)coletar(d,i,turnos[i.casa.continente].e,bal)
 }
 if(op.hortaAtiva!==false)horta(grupo,eco.estacao,bal,op,turnos,d);
 // A mesma ordem vale em cada fase. Ninguém faz a refeição de outra pessoa duas vezes.
 for(const i of grupo)if(i.anos<4)cuidado(i,indice,moradores,filhos,bal,op);
 for(const {anos,m,casa} of grupo)if(anos>=4&&m.fome>=25){
  // A fração que ultrapassaria a saciedade permanece disponível em casa.
  const alvo=Math.min(1,Math.floor(m.fome*1e6/41)/1e6);
  const bolsa=retirar(m,'bolsa',alvo);
  const q=porcao(bolsa+retirar(casa,'estoque',porcao(alvo-bolsa)));
  comer(m,q);
  if(bal)bal.consumo+=q
 }
 for(const i of grupo)if(i.anos>=4&&i.anos<12)dependente(i,indice,bal);
 if(op.partilha!==false)for(const i of grupo)repartir(i,s,indice,filhos,lotacao,op,bal);
 for(const i of grupo)if(i.anos>=4&&i.anos<18&&i.m.fome>=70)
  cuidado(i,indice,moradores,filhos,bal,op);
 // Depois dos menores, os adultos com fome têm acesso às frações de
 // alimento que sobram na própria casa. Ninguém precisa doar à distância.
 for(const i of grupo)if(i.anos>=18&&i.m.fome>=55){
  const {casa,m,p}=i;
  let falta=.5;
  for(const outro of moradores[p.casa]){
   if(outro.anos<18||outro.m.fome>=40)continue;
   falta=porcao(falta-retirar(outro.m,'bolsa',falta));
   if(!falta)break
  }
  falta=porcao(falta-retirar(casa,'estoque',falta));
  comer(m,.5-falta);
  if(bal)bal.consumo+=.5-falta
 }
 for(const {m,casa,sobra} of grupo){
  const total=porcao(casa.estoque+m.bolsa+sobra);
  casa.estoque=Math.min(casa.capacidade,total);
  m.bolsa=Math.min(2,porcao(total-casa.estoque));
  if(bal)bal.perdas+=Math.max(0,total-casa.estoque-m.bolsa)
 }
 for(let c=0;c<8;c++){
  const casa=s.casas[c],antes=casa.estoque;
  casa.estoque=Math.floor(antes*(conservar[c]?95:88)*1e4)/1e6;
  // Memória local dos dias em que faltaram cerca de quatro dias
  // de alimento por pessoa. Peso de 1/120 para a experiência atual.
  casa.inseguranca=lotacao[c]?porcao(((casa.inseguranca||0)*119+
    Number(casa.estoque<1.4*lotacao[c]))/120):0;
  if(bal)bal.perdas+=antes-casa.estoque
 }
 for(const {m,casa,anos} of grupo)if(anos>=4){
  m.cansaco=limitar(porcao(m.cansaco-turnos[casa.continente].sono));
  if(m.fome>=90||m.sede>=95){m.diasFome++;m.saude=limitar(m.saude-3.5)}
  else if(m.fome<40&&m.sede<50){m.diasFome=0;m.saude=limitar(m.saude+2)}
 }
 if(bal)op.dia(d,s,bal)
}
function fichas(d,s){
 return Ilha.vivos(s).map(({id,nome})=>{
   const p=d.mentes[id];
   return {id,nome,buscas:p?.buscas||0,frutos:p?.frutos||0,recentes:p?.mem.join(' ')||'',
     ...p?.ultima||{acao:null,sucesso:null,peso:null,estimativas:null,neblina:false,alto:false}}
 })
}
// O mês guarda segundos de referência. As fronteiras usam nanossegundos inteiros
// na coordenada local do mês para não perder precisão com os séculos.
const NS=1e9,MES=7200*NS;
function instanteDia(mes,dia){
 return Math.round(((dia-Math.floor(mes/12)*365)*86400/365-(mes%12)*7200)*NS)
}
function dias(d){
 const ticks=Math.round(d.seg*NS);
 let n=Math.floor((d.mes*7200+d.seg)*365/86400);
 if(instanteDia(d.mes,n)>ticks)n--;
 if(instanteDia(d.mes,n+1)<=ticks)n++;
 return n
}
function anterior(d,s){
 d.anterior={dia:d.dia,fichas:Ilha.vivos(s).map(({id})=>{
  const u=d.mentes[id].ultima;
  return {id,acao:u?.acao??null,sucesso:u?.sucesso??null,estimativas:u?.estimativas??null}
 })}
}
function mes(d,s,op){
 Ilha.mes(s,d.mentes,d.ecologia,op);
 d.mes=s.mes;d.seg=0;
 d.ecologia.estacao=Math.floor((d.mes%12)/3);
 const ids=new Set();
 for(const p of Ilha.vivos(s)){
  ids.add(p.id);
  if(!d.mentes[p.id])d.mentes[p.id]=criar(p.id,d.semente,Ilha.idade(s,p)<4)
 }
 for(const id in d.mentes)if(!ids.has(+id))delete d.mentes[id];
 Natureza.mes(d,s,op);
 Heranca.preparar(d,s);
 if(Crises.mes(d,s,op)){
  const vivos=Ilha.vivos(s),atuais=new Set(vivos.map(p=>p.id));
  for(const id in d.mentes)if(!atuais.has(+id))delete d.mentes[id];
  const locais=new Set(vivos.map(p=>s.casas[p.casa].continente));
  d.regioes.forEach((r,i)=>{if(!locais.has(i))r.nivel=r.obra=r.saber=0})
 }
 Heranca.mes(d,s,op);
 for(const p of Ilha.vivos(s)){
  const casa=s.casas[p.casa];
  if(casa.abrigo===4&&Ilha.idade(s,p)>=18&&d.mentes[p.id].saude>=65&&Heranca.sabe(d,p,'telhado')&&
     d.regioes[casa.continente].nivel>=2&&casa.estoque>=4){
    casa.abrigo=6;
    Observador.anotar(d,{tipo:'ampliacao',regiao:casa.continente,ids:[p.id],texto:p.nome+' organizou a ampliação da casa '+(p.casa+1)+'.'})
  }
 }
 Observador.mes(d,s);
 op.mes?.(d,s)
}
function passar(d,s,segundos,op={}){
 if(!Number.isFinite(segundos)||segundos<0)throw Error('intervalo inválido');
 // Blocos finitos preservam a precisão também para lotes longos de laboratório.
 while(segundos>0){
  const bloco=Math.min(86400,segundos);
  let restante=Math.round(bloco*NS),pos=Math.round(d.seg*NS);
  segundos-=bloco;
  while(restante>0){
   const prox=instanteDia(d.mes,d.dia+1);
   const fim=Math.min(pos+restante,prox,MES);
   if(fim<pos)throw Error('calendário inconsistente');
   restante-=fim-pos;pos=fim;d.seg=pos/NS;
   const virou=pos===prox;
   if(virou)anterior(d,s);
   if(pos===MES){mes(d,s,op);pos=0}
   if(virou)dia(d,s,op)
  }
 }
}
g.Aprender={passar,rotina,dias,fichas,decidir,criar,sorte,ambiente}
})(globalThis);
