// Herança fictícia de Cedro. Nenhum sorteio daqui consome o gerador social.
// Cada traço contém duas variantes transmitidas e a expressão própria da pessoa.
(function(g){
'use strict';
const campos={
 rosto:'oval|alongado|maçãs salientes|quadrado|largo|arredondado|anguloso',
 olhos:'azul-acinzentados|verde-acinzentados|castanho-mel|castanho-quentes|castanhos|castanho-escuros',
 formato:'arredondado|amendoado|alongado',pele:'clara|dourada|morena clara|morena|escura',
 cabelo:'loiro-escuro|ruivo|castanho|castanho-escuro|preto',textura:'liso|ondulado|cacheado|crespo',
 sardas:'ausentes|discretas|marcadas',estatura:'baixa|média|alta',porte:'esguio|médio|compacto|atlético',
 bracos:'finos|médios|definidos|musculosos',tronco:'estreito|médio|largo',
 quadris:'estreitos|médios|largos',pernas:'curtas|médias|longas',
 panturrilhas:'finas|médias|marcadas|largas',cintura:'estreita|média|larga',tornozelos:'finos|médios|largos',
 ombros:'estreitos|médios|largos',busto:'discreto|médio|cheio',gluteos:'discretos|médios|volumosos'
};
const chaves=Object.keys(campos),opcoes=Object.values(campos).map(t=>t.split('|'));
// Ordem fixa dos fundadores. Penteado, roupa, barba e ofício não são hereditários.
const iniciais=['0212221111112101121','1524430202002001101','2512400021120111112','1100112133211211211','3414430221221321121','4402410023211311211','5001011201012100011','6323400132211211211'];
const nomes=['Secagem e conservação','Reforço de telhados','Registro de técnicas'];
const ids=['conserva','telhado','registro'];
const metodos=['prática','orientação','anotação','redescoberta'];
const textos=['Secar as porções da colheita e guardá-las antes do inverno.','Travar as vigas e amarrar cada borda à armação.','Anotar os materiais, a ordem dos passos e o resultado.'];
const id=p=>p?.id??p;
const regiao=(s,p)=>s.casas[p.casa].continente;
function acaso(d,a,b,c){
 let x=d.semente^Math.imul(a,0x491b37ad)^Math.imul(b,0x369dea0f)^Math.imul(c,0x31848bab);
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296
}
const arred=x=>Math.round(x*1000)/1000;
function nota(d,tipo,texto,ids,regiao){
 g.Observador?.anotar(d,{tipo,texto,ids,regiao,origem:'natural'})
}
function criar(d,p,avisar){
 const c=d.cultura,prog=p.pais.map(i=>c.pessoas[i]),[a,b]=prog,base=p.pais.length?null:iniciais[p.id-1];
 const sorte=(k,v)=>acaso(d,p.id,k,170+v);
 let codigo='';
 for(let k=0;k<chaves.length;k++){
  const n=opcoes[k].length;
  if(base){codigo+=base[k].repeat(3);continue}
  const de=(q,v)=>q?+q.g[3*k+Math.floor(sorte(k,v)*2)]:Math.floor(sorte(k,v)*n);
  let x=de(a,0),y=de(b,1);
  // Variação espontânea de um traço, independente dos habitantes anteriores.
  const novo=sorte(k,2)<.004;
  if(novo)x=(x+1+Math.floor((n-1)*sorte(k,3)))%n;
  // Traços ordenados admitem valores intermediários. As duas linhagens
  // participam da escolha com o mesmo critério, sem preferência por sexo.
  const r=sorte(k,4),intervalo=(!k||k===8)?0:Math.abs(x-y)/(3*n);
  const z=novo?x:r<.5-intervalo?x:r>=.5+intervalo?y:Math.round((x+y)/2);
  codigo+=''+x+y+z;
  if(novo&&avisar&&(c.perdidos[k]&(1<<z))){
   nota(d,'reaparecimento','Uma variação independente voltou a aparecer em '+p.nome+'.',[p.id],regiao(d.mundo,p));
   c.perdidos[k]&=~(1<<z)
  }
 }
 const misturar=(k,j)=>{
  const w=.2+.6*sorte(30,j);
  return (a?.[k]||0)*w+(b?.[k]||0)*(1-w)
 };
 const apt=(k,j)=>arred(a&&b?Math.max(25,Math.min(75,misturar(k,j)+8*(sorte(31,j)-.5))):36+28*sorte(31,j));
 const ganho=k=>a?.[k]||b?.[k]?Math.max(.001,arred(misturar(k,k==='a'?3:4))):0;
 const q={g:codigo,f:apt('f',1),i:apt('i',2),a:ganho('a'),b:ganho('b'),t:[0,0,0]};
 c.pessoas[p.id]=q;
 if(avisar&&(q.a||q.b))nota(d,'heranca',p.nome+' herdou ganhos familiares de sobrevivência.',[p.id,...p.pais],regiao(d.mundo,p))
}
const lugar=()=>({registros:{},escola:0,faculdade:0,aulas:0,dominio:0,perda:0});
function iniciar(d){
 const c=d.cultura??={v:1,pessoas:{},locais:Array.from({length:7},lugar),perdidos:chaves.map(()=>0)};
 for(const p of d.mundo.pessoas)if(!c.pessoas[p.id])criar(d,p,false)
}
function vantagem(d,p,forca,intelecto){
 const q=d.cultura.pessoas[id(p)];
 if(!q||![forca,intelecto].every(x=>Number.isFinite(x)&&x>=0))throw Error('ganho');
 q.a=arred(q.a+forca);q.b=arred(q.b+intelecto)
}
function sabe(d,p,tecnica){
 return Array.isArray(d.cultura?.pessoas[id(p)]?.t[ids.indexOf(tecnica)])
}
function retrato(d,s,p){
 const q=d.cultura.pessoas[p.id];if(!q)return null;
 const tracos={},adulto=Ilha.idade(s,p)>=18;
 for(let k=0;k<(adulto?chaves.length:7);k++){
  if(chaves[k]==='busto'&&p.sexo!=='F')continue;
  tracos[chaves[k]]=opcoes[k][+q.g[k*3+2]]
 }
 const tecnicas=[];
 q.t.forEach((v,k)=>{
  if(Array.isArray(v))tecnicas.push({id:ids[k],nome:nomes[k],nivel:v[0],professorId:v[1],professor:v[4],fonte:metodos[v[2]],mes:v[3]})
 });
 return {tracos,forca:arred(q.f+q.a),intelecto:arred(q.i+q.b),ganhoForca:q.a,ganhoIntelecto:q.b,tecnicas}
}
function local(d,i){
 const l=d.cultura.locais[i];
 return {escola:!!l.escola,faculdade:!!l.faculdade,registros:Object.entries(l.registros).map(([id,v])=>{
  const k=ids.indexOf(id);return {id,nome:nomes[k],autor:v[0],mes:v[1],nivel:v[2],texto:textos[k]}
 })}
}
function preparar(d,s){
 for(const p of s.pessoas)if(!d.cultura.pessoas[p.id])criar(d,p,true)
}
function mes(d,s,op={}){
 if(!d.cultura)iniciar(d);
 const c=d.cultura,hab=c.pessoas,lista=Array.from({length:7},()=>[]),retidos=new Set(),ativos=new Map();
 let muda=false;
 for(const p of s.pessoas){
  retidos.add(p.id);
  if(p.nascimento===s.mes)muda=true;
  if(!hab[p.id]){criar(d,p,true);muda=true}
  if(p.morte===null){ativos.set(p.id,p);lista[regiao(s,p)].push(p)}
  else if(p.morte===s.mes)muda=true
 }
 for(const k in hab)if(!retidos.has(+k))delete hab[k];
 if(muda){
  // Um traço ainda oculto numa das duas variantes não desapareceu.
  for(let k=0;k<chaves.length;k++){
   let presentes=0,semFilhos=0;
   for(const p of s.pessoas){
    const g=hab[p.id].g;
    if(p.morte===null)presentes|=1<<g[k*3]|1<<g[k*3+1]|1<<g[k*3+2];
    else if(p.morte===s.mes&&!p.filhos)semFilhos|=1<<g[k*3+2]
   }
   c.perdidos[k]=(c.perdidos[k]|semFilhos)&~presentes
  }
 }
 for(let r=0;r<7;r++){
  const l=c.locais[r],grupo=lista[r],nivel=d.regioes[r].nivel;
  const aptos=grupo.filter(p=>Ilha.idade(s,p)>=6&&d.mentes[p.id]?.saude>=40&&d.mentes[p.id].fome<75);
  const mestres=aptos.filter(p=>Ilha.idade(s,p)>=18);
  // Retrato do início do mês. Não há cadeia instantânea de professores.
  const tutores=ids.map((_,k)=>mestres.filter(p=>Array.isArray(hab[p.id].t[k])));
  let ensinou=false,dominio=0;
  for(const p of grupo)for(let k=0;k<3;k++)if(Array.isArray(hab[p.id].t[k]))dominio|=1<<k;
  for(let k=0;k<3;k++){
   const bit=1<<k,tec=ids[k],reg=l.registros[tec];
   if(l.dominio&bit&&!(dominio&bit)){
    l.perda|=bit;
    nota(d,'perda',nomes[k]+' ficou sem praticantes locais.'+(reg?' Há uma anotação.':''),[],r)
   }
   const ensinam=tutores[k],adultos=new Set(ensinam.map(x=>x.id));
   for(const p of aptos){
    const q=hab[p.id],t=q.t[k],idade=Ilha.idade(s,p),casa=s.casas[p.casa],m=d.mentes[p.id];
    const chance=acaso(d,p.id,s.mes,320+k);
    if(Array.isArray(t)){
     // A prática consolida o domínio, sem transmitir uma técnica por nascimento.
     if(t[0]<3&&s.mes-t[3]>=24*t[0]&&chance<.06)t[0]++;
     if(idade>=18&&sabe(d,p,'registro')&&t[0]>=2&&(l.registros[tec]?.[2]||0)<t[0]&&chance>.93){
      l.registros[tec]=[p.id,s.mes,t[0]];
      nota(d,'registro',p.nome+' registrou a técnica de '+nomes[k].toLowerCase()+'.',[p.id],r)
     }
     continue
    }
    const pai=p.pais.find(n=>adultos.has(n));
    let mestre=pai?ativos.get(pai):null;
    if(!mestre&&ensinam.length){
     const guia=ensinam[Math.floor(acaso(d,p.id,s.mes,411+k)*ensinam.length)];
     if(l.escola||p.casa===guia.casa||p.amizades[guia.id]>=38||chance<.17)mestre=guia
    }
    const pratica=k===0?casa.estoque>1&&m.frutos>=8&&d.ecologia.estacao===2:
      k===1?nivel>=1&&(p.talento===4||casa.desgaste>0||nivel>=2):nivel>=2&&m.buscas>=60&&q.t.slice(0,2).some(Array.isArray);
    const fonte=mestre?1:reg?2:l.perda&bit?3:0;
    if(!mestre&&!reg&&(idade<12||!pratica))continue;
    if(chance>Math.min(.94,(q.i+q.b)/100+(mestre&&l.escola ? .2 : 0)))continue;
    const pontos=t+(mestre?3+Number(!!l.faculdade):reg?2:1);
    if(pontos<12){q.t[k]=pontos;continue}
    q.t[k]=[1,mestre?.id??null,fonte,s.mes,mestre?.nome??null];
    dominio|=bit;l.perda&=~bit;
    if(mestre){ensinou=true;l.aulas++}
    const frase=mestre?' aprendeu com '+mestre.nome+' a técnica de':reg?' recuperou, por uma anotação, a técnica de':fonte===3?' redescobriu a técnica de':' descobriu a técnica de';
    nota(d,['descoberta','ensino','recuperacao','redescoberta'][fonte],p.nome+frase+' '+nomes[k].toLowerCase()+'.',mestre?[p.id,mestre.id]:[p.id],r)
   }
  }
  l.dominio=dominio;
  if(!grupo.length){l.escola=l.faculdade=l.aulas=0;continue}
  const docentes=mestres.filter(p=>hab[p.id].t.filter(Array.isArray).length>=2);
  if(!docentes.length||nivel<2)l.escola=l.faculdade=0;
  if(nivel<4||docentes.length<2)l.faculdade=0;
  if(!l.escola&&nivel>=2&&docentes.length>=2&&l.aulas>=3&&ensinou&&acaso(d,r,s.mes,560)<.55){
   l.escola=s.mes;nota(d,'escola','Os moradores organizaram uma escola.',docentes.slice(0,2).map(p=>p.id),r)
  }
  if(l.escola&&!l.faculdade&&nivel>=4&&s.mes-l.escola>=36&&l.aulas>=9&&Object.keys(l.registros).length>=3&&docentes.length>=3&&ensinou&&acaso(d,r,s.mes,561)<.45){
   l.faculdade=s.mes;nota(d,'faculdade','Os professores fundaram uma faculdade.',docentes.slice(0,3).map(p=>p.id),r)
  }
 }
}
function validar(d){
 const c=d.cultura;
 if(c?.v!==1||c.locais?.length!==7||c.perdidos?.length!==chaves.length)throw Error('cultura');
 const nat=x=>Number.isSafeInteger(x)&&x>=0;
 for(const l of c.locais){
  if(![l.escola,l.faculdade,l.aulas,l.dominio,l.perda].every(nat)||l.faculdade&&!l.escola||l.dominio>7||l.perda>7)throw Error('ensino');
  for(const [id,v]of Object.entries(l.registros))
   if(!ids.includes(id)||v.length!==3||!v.every(nat)||!v[0]||v[1]>d.mes||v[2]<2||v[2]>3)throw Error('anotação')
 }
 for(const p of d.mundo.pessoas){
  const q=c.pessoas[p.id];
  if(!q||typeof q.g!=='string'||q.g.length!==chaves.length*3||![q.a,q.b,q.f,q.i].every(x=>Number.isFinite(x)&&x>=0)||q.t?.length!==3)throw Error('herança');
  for(let k=0;k<q.g.length;k++)if(!opcoes[Math.floor(k/3)][q.g[k]])throw Error('traço');
  for(const t of q.t){
   if(!Array.isArray(t)){if(!nat(t)||t>=12)throw Error('prática');continue}
   if(t.length!==5||!nat(t[0])||t[0]<1||t[0]>3||!nat(t[2])||!metodos[t[2]]||!nat(t[3])||t[3]>d.mes)throw Error('técnica');
   if(t[2]===1?(!nat(t[1])||!t[1]||t[1]===p.id||typeof t[4]!=='string'):(t[1]!==null||t[4]!==null))throw Error('professor')
  }
 }
}
g.Heranca={iniciar,preparar,mes,validar,sabe,local,retrato,vantagem};
})(globalThis);
