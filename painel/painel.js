/* ØRIGEM 01.6.6. A aldeia e seu relógio vivem no computador. */
(()=>{
'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const dlg=$('#modal'), lista=$('#lista');
const paths={
 livro:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
 vento:'M3 8h10a3 3 0 1 0-3-3M3 12h16a3 3 0 1 0-3-3M5 16h8a3 3 0 1 1-3 3',
 grade:'M3 3h18v18H3zM9 3v18m6-18v18M3 9h18M3 15h18',
 mais:'M5 12h14M12 5v14',menos:'M5 12h14',
 centro:'M12 5a7 7 0 1 1 0 14 7 7 0 1 1 0-14M12 2v5m0 10v5M2 12h5m10 0h5',
 ampliar:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 encolher:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 atualizar:'M20 10A8 8 0 1 0 19 16M20 4v6h-6',
 pausa:'M6 5h4v14H6zM14 5h4v14h-4z',play:'M6 4v16l13-8z',
 arvore:'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4m-6 4v-4h12v4',
 localizar:'M12 22c-4-5-8-9-8-13a8 8 0 0 1 16 0c0 4-4 8-8 13ZM12 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
 info:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 11v5m0-9v.3',
 sun:'M12 2v2m0 16v2m10-10h-2M4 12H2m3-7 1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
 close:'M6 6l12 12M18 6 6 18',heart:'M12 20C-5 10 6 0 12 7c6-7 17 3 0 13Z',home:'M3 11 12 3 21 11M5 10v10h14V10m-9 10v-6h4v6',
 leaf:'M3 21 15 9M6 17C2 5 16 6 20 3c1 15-7 17-14 14Z',star:'M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3Z',
 next:'M9 6l6 6-6 6',users:'M9 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm-7 8c0-8 14-8 14 0M16 5q6 3 0 6m2 4q4 1 4 5',
 clock:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 7v5l4 2'
};
const ico=k=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="none" aria-hidden="true"><path d="'+(paths[k]||paths.star)+'"/></svg>';
$$('[data-i]').forEach(b=>b.innerHTML=ico(b.dataset.i));
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const fmt=n=>Number(n).toLocaleString('pt-BR');
const mes=n=>'Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' ')[n%12]+' · Ano '+(1+Math.floor(n/12));
const horario=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const data=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'medium'});
const modos={ativo:'Em movimento',lento:'Ritmo reduzido',aguardando:'Em espera',capacidade:'Pausa de proteção',fim:'Ciclo encerrado'};

const abas=$$('.tabs button');
let dados,indice,fichas,vivos,casais,menores,aba='moradores',vista=null,destaque=null,origemModal=null;
let online=false,lendo=null,enviando=false;
const buscar=id=>indice.get(id);
const vivo=p=>p.morte===null;
let descendentes;
const filhos=p=>descendentes.get(p.id)||[];
const bloqueio=()=>['fim','capacidade'].includes(dados?.modo);
const filtro=$('#filtro'),tamanho=48;
let pagina=0,paginaEscolhas=0;
const simplificar=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function paginar(grupo,modal=false){
 const n=grupo.length,ultima=Math.max(0,Math.ceil(n/tamanho)-1);
 const i=Math.max(0,Math.min(ultima,modal?paginaEscolhas:pagina));
 if(modal)paginaEscolhas=i;else pagina=i;
 const controle=(delta,rotulo,off)=>'<button data-pagina="'+delta+'" '+(off?'disabled':'')+'>'+rotulo+'</button>';
 const barra=ultima?'<div class="paginas">'+controle(-1,'Anterior',!i)+'<span>'+(i+1)+' de '+fmt(ultima+1)+'</span>'+controle(1,'Próxima',i===ultima)+'</div>':'';
 return [grupo.slice(i*tamanho,(i+1)*tamanho),barra]
}
filtro.oninput=()=>{pagina=0;listar();lista.scrollTop=0};
const vinculo=p=>p.vinculo==='casamento'?'Casamento':'Namoro';
const idade=p=>{
 if(p.idade>0)return fmt(p.idade)+(p.idade===1?' ano':' anos');
 const meses=(p.morte??dados.mes)-p.nascimento;
 return meses?fmt(meses)+(meses===1?' mês':' meses'):'recém-nascid'+(p.sexo==='F'?'a':'o')
};
const nome=p=>esc(p.nome)+(vivo(p)?'':' †');
const avatar=p=>'<span class="avatar c'+p.id%8+'" aria-hidden="true">'+esc(p.nome[0])+'</span>';
const trilha=f=>f?.acao==='A'||f?.acao==='B';
const acao=f=>trilha(f)?'Trilha '+f.acao+(f.sucesso?' · Com alimento':' · Sem alimento'):f?.acao==='água'?'Bebeu água':f?.acao==='descanso'?'Descansou':buscar(f?.id)?.idade<4?'Com a família':'Sem decisão registrada';
const noticia=e=>({fundacao:'home',construcao:'home',nascimento:'star',amizade:'users',falecimento:'leaf',casamento:'heart',namoro:'heart',safra:'leaf',maioridade:'star'})[e.tipo]||'info';
const terras=['Cedro','Campos do Oeste','Montanhas do Norte','Floresta do Sudoeste','Dunas do Leste','Porto do Sudeste','Vulcão do Noroeste'];
const lugar=p=>terras[p.continente]||terras[0];
const mapa=MapaIlha($('#map'),id=>abrir('ficha',id),t=>$('#horaLocal').textContent=t);
for(const modo of ['plano','globo'])$('#'+modo).onclick=()=>{
 mapa.modo(modo);
 for(const k of ['plano','globo'])$('#'+k).setAttribute('aria-pressed',String(modo===k))
};
$('#aproximar').onclick=()=>mapa.zoom(1.35);
$('#afastar').onclick=()=>mapa.zoom(1/1.35);
$('#centro').onclick=()=>{destaque=null;redesenhar();listar();mapa.centro()};
$('#grade').onclick=()=>{
 const b=$('#grade'),v=b.getAttribute('aria-pressed')!=='true';
 mapa.grade(v);b.setAttribute('aria-pressed',String(v));
 b.setAttribute('aria-label',v?'Ocultar coordenadas':'Mostrar coordenadas')
};
function ampliar(){
 const b=$('#ampliar'),v=$('.mapa').classList.toggle('grande');
 b.setAttribute('aria-pressed',String(v)); b.title=v?'Reduzir o mapa':'Ampliar o mapa';
 b.setAttribute('aria-label',b.title);b.innerHTML=ico(v?'encolher':'ampliar');
 if(v)$('.mapa').scrollIntoView({block:'start'});
}
$('#ampliar').onclick=ampliar;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open&&$('.mapa').classList.contains('grande'))ampliar()});
function territorios(){
 const n=dados.regioes.filter(r=>r.moradores).length;
 $('#ocupacao').textContent=n+' de 7 habitadas';
 preencher($('#terras'),dados.regioes.map((r,i)=>'<button data-terra="'+i+'" class="'+(r.moradores?'povoada':'livre')+'"><span>'+esc(r.nome)+'</span><strong>'+r.moradores+'</strong><small>'+esc(r.bioma)+'</small></button>').join(''))
}
function horarioLocal(i){
 const t=dados.horarios[i],min=Math.floor(t.hora*60),dois=v=>String(v).padStart(2,'0');
 return dois(Math.floor(min/60))+':'+dois(min%60)+' · '+t.turno
}
function guia(i){
 const r=dados.regioes[i],moradores=vivos.filter(p=>p.continente===i);
 const tipos={inseto:'Insetos',terra:'Em terra',doméstico:'Junto às casas',rio:'Água doce',mar:'Oceano',ave:'Aves'};
 const total=r.fauna.filter(a=>a.quantidade>0).length;
 const titulo='<div class="linha local"><b>'+esc(r.bioma)+'</b><span>'+horarioLocal(i)+'</span></div>';
 const menu='<nav class="navegaTerra" aria-label="Escolha um território">'+dados.regioes.map((t,j)=>'<button data-terra="'+j+'" aria-pressed="'+(j===i)+'">'+esc(t.nome)+'</button>').join('')+'</nav>';
 const estoque=r.trilhas.map((t,k)=>'<div><label for="trilha'+k+'">'+(k?'B':'A')+' · '+esc(r.recursos[k])+'</label><meter id="trilha'+k+'" min="0" max="'+t.cap+'" value="'+t.estoque+'"></meter><b>'+fmt(Math.floor(t.estoque*10)/10)+' / '+t.cap+'</b></div>').join('');
 const lista=[...new Set(r.fauna.map(a=>a.tipo))].map(t=>'<h4>'+esc(tipos[t]||t)+'</h4><ul class="bichos">'+r.fauna.filter(a=>a.tipo===t).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')).map(a=>'<li><span>'+esc(a.nome)+'</span><b>'+fmt(a.quantidade)+'</b></li>').join('')+'</ul>').join('');
 return titulo+menu+'<div class="box"><b>'+esc(r.arquitetura)+' · '+(r.moradores===1?'1 morador':fmt(r.moradores)+' moradores')+'</b>'+
  (r.moradores?'<p class="sub">O trabalho e a experiência dos adultos permitem melhorar as moradias.</p><div class="vinculo">'+moradores.slice(0,10).map(p=>'<button data-id="'+p.id+'">'+nome(p)+'</button>').join('')+'</div>':'<p class="sub">A paisagem se mantém natural enquanto a região estiver desabitada.</p>')+
  '</div>'+ensino(r.ensino)+'<h3>Alimento disponível nas trilhas</h3><div class="fontes">'+estoque+'</div><h3>Censo de animais · '+total+' tipos presentes</h3><p class="sub">Estimativa mensal por tipo. Os desenhos no mapa representam parte da fauna.</p>'+lista
}
const reduzir=matchMedia('(prefers-reduced-motion: reduce)');
function redesenhar(){
 if(!dados)return;
 const foco=vista?.id||destaque;
 const n=Math.min(36,vivos.length);
 const grupo=Array.from({length:n},(_,i)=>vivos[Math.floor(i*vivos.length/n)]);
 const alvo=buscar(foco);
 if(alvo&&vivo(alvo)&&!grupo.includes(alvo))grupo[n-1]=alvo;
 $('#amostra').textContent=n<vivos.length?'Mapa ilustrativo · Amostra de '+n+' entre '+fmt(vivos.length)+'. Localize qualquer morador pela ficha.':'Arraste o mapa ou o globo. Selecione uma pessoa para ver a ficha.';
 mapa.atualizar(grupo,foco,!online||reduzir.matches||dlg.open||!['ativo','lento'].includes(dados.modo)||!dados.ritmo,dados);
 const p=buscar(destaque);
 $('#seguir').hidden=!p;
 if(p)$('#seguir').innerHTML=ico('localizar')+nome(p)+ico('close')
}
reduzir.addEventListener('change',redesenhar);

// Atualizações da aldeia conservam a rolagem e a pessoa selecionada pelo teclado.
const anteriores=new WeakMap();
function preencher(alvo,html){
 if(anteriores.get(alvo)===html)return;
 const ativo=alvo.contains(document.activeElement)?document.activeElement:null;
 const rolagem=alvo===lista?lista:dlg,topo=rolagem.scrollTop;
 alvo.innerHTML=html;
 anteriores.set(alvo,html);
 if(ativo&&ativo!==alvo){
  const qual=[...alvo.querySelectorAll('button')].find(b=>b.outerHTML===ativo.outerHTML||
   (b.dataset.ev===undefined&&JSON.stringify(b.dataset)===JSON.stringify(ativo.dataset)));
  (qual|| (alvo===lista?lista:$('#fechar'))).focus({preventScroll:true})
 }
 rolagem.scrollTop=topo
}
function relacao(titulo,pessoas){
 const grupo=pessoas.filter(Boolean);if(!grupo.length)return '';
 return '<h3>'+titulo+'</h3><div class="vinculo">'+grupo.map(p=>'<button data-id="'+esc(p.id)+'">'+nome(p)+'</button>').join('')+'</div>'
}
function mudanca(p,f){
 const anterior=dados.anterior?.fichas?.find(x=>x.id===p.id);
 if(!anterior?.estimativas||!f.estimativas||!trilha(anterior)||!trilha(f))return '';
 const k=anterior.acao==='A'?0:1;
 const antes=fmt(anterior.estimativas[k]),depois=fmt(f.estimativas[k]);
 const variacao=antes===depois?'ficou em '+antes+'%':(Number(antes)>Number(depois)?'caiu':'subiu')+' de '+antes+'% para '+depois+'%';
 const opcao=f.estimativas[f.acao==='A'?0:1]<Math.max(...f.estimativas);
 return '<section class="aprendeu"><h3>O que mudou para '+nome(p)+'</h3><p>No dia '+fmt(dados.anterior.dia)+', '+nome(p)+' voltou '+(anterior.sucesso?'com':'sem')+' alimento da trilha '+anterior.acao+'. Na busca seguinte, a estimativa para essa trilha '+variacao+'.</p>'+
 (opcao?'<p>'+nome(p)+' explorou a trilha de menor estimativa.</p>':'')+'</section>'
}
function aprendizado(p){
 const f=fichas.get(p.id);
 if(!f||!vivo(p))return '';
 if(!f.acao)return '<div class="box"><h3>Aprendizado individual</h3><p>'+(p.idade<4?'Até os quatro anos, a criança acompanha a família.':'Ainda não há uma escolha registrada para '+nome(p)+'.')+'</p></div>';
 const contexto=(f.neblina?'Neblina':'Céu limpo')+' · '+(f.alto?'Rio alto':'Rio baixo');
 const estimativas=f.estimativas?'<p>Antes da escolha, a chance estimada de encontrar alimento era de '+fmt(f.estimativas[0])+'% na trilha A e '+fmt(f.estimativas[1])+'% na B.</p>':'';
 const fator=f.peso?(f.buscas===1?'<p>Sem visitas anteriores, a primeira escolha foi ao acaso.</p>':'<p class="sub">Maior peso na previsão · '+esc(f.peso)+'</p>'):'';
 const visitas=f.recentes.map(x=>'<span class="'+(x.endsWith('+')?'com':'')+'">'+esc(x)+'</span>').join('');
 return '<div class="box"><h3>Dia '+fmt(dados.dia)+' · Escolha individual</h3><b>'+acao(f)+'</b><div class="sub">'+contexto+'</div>'+estimativas+fator+'</div>'+mudanca(p,f)+
 '<h3>Buscas de '+nome(p)+'</h3><p>'+fmt(f.frutos)+' de '+fmt(f.buscas)+' com alimento.</p>'+
 (visitas?'<div class="passos">'+visitas+'</div><p class="sub">Até oito visitas, da mais antiga à mais recente. O sinal + indica uma busca com alimento e o sinal - indica uma volta sem alimento.</p>':'')
}
const rotulos={
 rosto:'Rosto',olhos:'Olhos',formato:'Formato dos olhos',pele:'Pele',cabelo:'Cabelo',textura:'Tipo de cabelo',sardas:'Sardas',estatura:'Estatura',porte:'Porte',bracos:'Braços',tronco:'Tronco',quadris:'Quadris',pernas:'Pernas',panturrilhas:'Panturrilhas',cintura:'Cintura',tornozelos:'Tornozelos',ombros:'Ombros',busto:'Busto',gluteos:'Glúteos'
};
function referencia(id,rotulo){
 const pessoa=buscar(id);
 return pessoa?'<button data-id="'+esc(id)+'">'+nome(pessoa)+'</button>':esc(rotulo||'Registro '+fmt(id))
}
function ensino(local){
 if(!local)return '';
 const instituicoes=[local.escola&&'Escola',local.faculdade&&'Faculdade'].filter(Boolean);
 const documentos=local.registros.map(r=>'<article class="anotacao"><strong>'+esc(r.nome)+' · Nível '+fmt(r.nivel)+'</strong><p>'+esc(r.texto)+'</p><div class="sub">Anotado por '+referencia(r.autor)+' · '+mes(r.mes)+'</div></article>').join('');
 return '<section class="conhecimentos"><h3>Ensino e registros</h3><p>'+(instituicoes.join(' · ')||'Sem escola ou faculdade ativa.')+'</p>'+
 (documentos||'<p class="sub">Nenhuma técnica registrada neste território.</p>')+'</section>'
}
function perfil(p){
 const q=p.perfil;
 if(!q)return '';
 const lista=Object.keys(rotulos).slice(0,p.idade>=18?undefined:7);
 const tracos=lista.filter(k=>q.tracos[k]).map(k=>'<div><dt>'+rotulos[k]+'</dt><dd>'+esc(q.tracos[k])+'</dd></div>').join('');
 const aptidao=(nome,valor,ganho)=>'<div><dt>'+nome+'</dt><dd>'+fmt(valor)+(ganho>0?'<small>Inclui bônus de '+fmt(ganho)+'</small>':'')+'</dd></div>';
 const tecnicas=q.tecnicas.map(t=>'<article class="anotacao"><strong>'+esc(t.nome)+' · Nível '+fmt(t.nivel)+'</strong><div class="sub">'+
  (t.professorId?'Orientação de '+referencia(t.professorId,t.professor):'Origem · '+esc(t.fonte))+' · '+mes(t.mes)+'</div></article>').join('');
 return '<div class="perfil"><h3>Características da simulação</h3><dl class="atributos">'+aptidao('Força',q.forca,q.ganhoForca)+aptidao('Inteligência',q.intelecto,q.ganhoIntelecto)+'</dl>'+
  '<h3>Traços familiares</h3><dl class="tracos">'+tracos+'</dl><h3>Técnicas aprendidas</h3>'+
  (tecnicas||'<p class="sub">Nenhuma técnica aprendida até agora.</p>')+'</div>'
}
function ficha(p){
 const fatos=dados.noticias.filter(e=>e.ids.includes(p.id)).slice(0,3);
 const bio='<p>'+(vivo(p)?idade(p):'Faleceu aos '+idade(p))+' · '+esc(p.oficio)+' · '+fmt(p.geracao)+'ª geração</p><p class="sub">'+
  (vivo(p)?(['noite','madrugada'].includes(dados.horarios[p.continente].turno)?'Descanso noturno':esc(p.atividade))+' · Casa '+fmt(p.lar+1):'Falecimento · '+mes(p.morte))+'</p>';
 const botoes='<div class="acoes"><button class="botao principal" data-arvore="'+esc(p.id)+'">'+ico('arvore')+'Árvore familiar</button>'+
  (vivo(p)?'<button class="botao" data-localizar="'+esc(p.id)+'">'+ico('localizar')+'Ver no mapa</button>':'')+'</div>';
 const parentes=relacao(vinculo(p),[buscar(p.par)])+relacao('Pais',p.pais.map(buscar))+relacao('Filhos',filhos(p))+relacao('Amizades próximas',p.amigos.map(buscar));
 return bio+(vivo(p)?'<p class="sub">'+lugar(p)+' · '+horarioLocal(p.continente)+(Number.isFinite(p.saude)?' · Saúde '+fmt(Math.round(p.saude))+'/100':'')+(dados.casas?.[p.lar]?' · Reserva da casa '+fmt(Math.round(dados.casas[p.lar].estoque*10)/10)+' porções':'')+'</p>':'')+botoes+perfil(p)+aprendizado(p)+parentes+(fatos.length?'<h3>Do diário da aldeia</h3>'+fatos.map(e=>'<p>'+mes(e.mes)+' · '+esc(e.texto)+'</p>').join(''):'')+'<div class="vinculo"><button data-voltar>Ver escolhas de todos</button></div>'
}
function arvore(p){
 const pais=p.pais.map(buscar).filter(Boolean),prole=filhos(p),par=buscar(p.par);
 const irmaos=[...new Set(p.pais.flatMap(id=>descendentes.get(id)||[]))].filter(q=>q.id!==p.id);
 const no=q=>'<button class="no'+(p===q?' central':'')+'" data-'+(p===q?'id':'arvore')+'="'+esc(q.id)+'" aria-label="'+(p===q?'Abrir ficha de ':'Ver árvore de ')+nome(q)+'">'+
 avatar(q)+'<strong>'+nome(q)+'</strong><small>'+(p===q?'Ver ficha':fmt(q.geracao)+'ª geração')+'</small></button>';
 const geracao=(grupo,classe,rotulo,vazio)=>{
  if(!grupo.length)return '<p class="vazio">'+vazio+'</p>';
  const linha='<div class="ramo '+classe+'">'+grupo.map(no).join('')+'</div>',eixo='<div class="eixo">'+rotulo+'</div>';
  return classe==='pais'?linha+eixo:eixo+linha
 };
 return '<div class="arvore"><p class="rotulo">'+fmt(p.geracao)+'ª geração · '+(p.nascimento<0?'Presente na fundação':'Nascimento em '+mes(p.nascimento))+'</p>'+
 geracao(pais,'pais','Pais','Sem pais registrados na ilha.')+
 '<div class="ramo">'+no(p)+'</div>'+
 geracao(prole,'filhos','Filhos','Sem filhos registrados.')+
 '<div class="parceria">'+(par?'<button class="item" data-arvore="'+esc(par.id)+'">'+ico('heart')+'<span><strong>'+nome(par)+'</strong><small>'+vinculo(p)+' desde '+mes(p.desde)+'</small></span>'+ico('next')+'</button>':'<p class="sub">Sem vínculo amoroso atual.</p>')+'</div>'+
 (irmaos.length?'<h3>Irmãos e irmãs</h3><div class="vinculo">'+irmaos.map(q=>'<button data-arvore="'+esc(q.id)+'">'+nome(q)+'</button>').join('')+'</div>':'')+
 '<p class="sub">Selecione um familiar para seguir a árvore. O sinal † indica quem já faleceu.</p></div>'
}
function escolhas(){
 const [grupo,barra]=paginar(vivos,true);
 return '<p>Dia '+fmt(dados.dia)+' da aldeia. Cada pessoa compara as próprias visitas com o céu e o nível do rio.</p>'+barra+
 (grupo.map(p=>'<button class="item" data-id="'+esc(p.id)+'">'+avatar(p)+'<span><strong>'+nome(p)+'</strong><small>'+acao(fichas.get(p.id))+'</small></span>'+ico('next')+'</button>').join('')||'<p>Nenhum morador vivo.</p>')
}
function informar(){
 const hora=dados?'<p>Última leitura em '+data.format(dados.utc)+', no horário de Brasília.</p>':'';
 return hora+'<div class="box"><h3>Relógio local</h3><b>'+periodo()+'</b><p>O tempo avança enquanto o programa está aberto no computador, mesmo que a aba esteja fechada. Ao parar o programa, o relógio também para.</p></div>'+
 '<p>Sol e Lua acompanham o relógio da aldeia. A hora local varia com a longitude. A estação e a latitude afetam o tempo de trabalho e descanso. O balanço de cada dia é registrado quando ele termina.</p>'+
 '<p>A primeira mudança pode acontecer a partir de 12 habitantes. Cada novo território exige mais quatro pessoas, crescimento no mês, uma casa cheia e adultos que permaneçam no centro. Cada região tem suas próprias reservas naturais.</p>'+
 '<p>Na edição normal, a partida é salva no computador. A demonstração usa um mundo temporário e não grava alterações.</p>'+
 '<p class="sub">O ciclo termina quando não há mais moradores vivos. O diário mostra até 96 notícias recentes.</p>'
}
function cronica(){
 const c=dados.observador;
 const [entradas,barra]=paginar(c.entradas,true);
 const lista=entradas.map(e=>{
  const origem=e.origem==='usuario'?'Por intervenção':'Natural';
  const onde=dados.regioes[e.regiao]?.nome||'Mundo';
  const pessoas=(e.ids||[]).map(buscar).filter(Boolean);
  return '<article class="notaCronica'+(e.origem==='usuario'?' usuario':'')+'"><small>'+mes(e.mes)+' · '+esc(onde)+' · '+origem+'</small><p>'+esc(e.texto)+'</p>'+
   (pessoas.length?'<div class="vinculo">'+pessoas.map(p=>'<button data-id="'+esc(p.id)+'">'+nome(p)+'</button>').join('')+'</div>':'')+'</article>'
 }).join('');
 return '<p class="sub">'+esc(c.nome)+' · '+esc(c.local)+' · '+fmt(c.entradas.length)+(c.entradas.length===1?' anotação':' anotações')+'</p>'+barra+
  '<div class="caderno">'+(lista||'<p>Ainda não há anotações. As próximas mudanças aparecerão aqui.</p>')+'</div>'
}
const nomesCrises={furacao:'Furacão',pandemia:'Pandemia'};
const explicacoes={
 furacao:'O furacão atinge um território habitado escolhido pela simulação. Pode causar mortes e danificar moradias e reservas de alimento.',
 pandemia:'A pandemia atinge todos os territórios habitados e causa mortes. O bônus de força e inteligência dos sobreviventes é uma regra de ficção.'
};
let pedido=null,retorno='';
function disponivel(tipo){
 return Object.hasOwn(nomesCrises,tipo)&&online&&['ativo','lento'].includes(dados.modo)&&
  dados.crises&&!dados.crises.pendente&&!pedido&&!enviando&&dados.vivos>=(tipo==='pandemia'?2:1)
}
function crises(){
 const c=dados.crises,u=c.ultima,pendente=c.pendente||pedido?.tipo;
 const passado=u?'<div class="box"><h3>Última ocorrência</h3><b>'+esc(nomesCrises[u.tipo])+' · '+mes(u.mes)+'</b><p>'+
  esc(dados.regioes[u.regiao]?.nome||'Mundo')+' · '+(u.origem==='usuario'?'Por intervenção':'Natural')+' · Intensidade '+fmt(u.intensidade)+'%</p><p>População de '+fmt(u.antes)+' para '+fmt(u.depois)+' · Mortes '+fmt(u.perdas)+'</p><p class="sub">'+
  (u.tipo==='furacao'?'Moradias danificadas · '+fmt(u.danos):'Sobreviventes com bônus · '+fmt(u.ganhos))+'</p></div>':'';
 const aviso=pendente?(c.pendente?'Programado para a próxima virada de mês · ':'Aguardando confirmação do motor · ')+nomesCrises[pendente]:
  !online?'Sem conexão. Aguarde uma nova leitura.':!['ativo','lento'].includes(dados.modo)?'A aldeia está parada.':retorno;
 const opcoes=Object.keys(nomesCrises).map(tipo=>'<article class="anotacao"><strong>'+nomesCrises[tipo]+'</strong><p>'+explicacoes[tipo]+'</p>'+
  '<button class="botao revisar" data-revisar="'+tipo+'" '+(disponivel(tipo)?'':'disabled')+'>Revisar intervenção</button>'+
  (tipo==='pandemia'&&dados.vivos<2?'<p class="sub">Exige dois moradores vivos.</p>':'')+'</article>').join('');
 return '<p>Crises registradas na aldeia · '+fmt(c.total)+'</p>'+passado+
  (aviso?'<div role="status" class="resposta">'+esc(aviso)+'</div>':'')+
  '<h3>Intervir na simulação</h3><p class="sub">As crises também podem ocorrer naturalmente. Cada intervenção fica identificada no Diário do Observador.</p>'+opcoes
}
function confirmarCrise(escolha){
 const tipo=escolha.tipo,permitir=disponivel(tipo)&&escolha.rev===dados.rev;
 return '<h3>'+mes(dados.mes)+' · '+fmt(dados.vivos)+' moradores</h3><p>'+explicacoes[tipo]+'</p>'+
  '<div class="risco">Esta ação afeta a partida em andamento na próxima virada de mês. Após o envio, não há como cancelar pelo painel.</div>'+
  (!permitir&&!enviando?'<p role="status">A situação mudou. Revise os dados antes de decidir.</p>':'')+
  '<div class="acoes"><button class="botao" data-cancelar '+(enviando?'disabled':'')+'>Cancelar</button>'+
  '<button class="botao confirmar" data-confirmar '+(permitir?'':'disabled')+'>'+(enviando?'Enviando...':'Confirmar '+nomesCrises[tipo].toLowerCase())+'</button></div>'
}
async function intervir(){
 if(vista?.tipo!=='confirmar'||!dlg.open)return;
 const tela=vista,{tipo,rev}=tela.evento;
 if(!disponivel(tipo)||rev!==dados.rev)return;
 enviando=true;retorno='';comandos();exibir();
 try{
  await lendo;
  if(vista!==tela||!dlg.open)return;
  if(!online||rev!==dados.rev||dados.crises.pendente||!['ativo','lento'].includes(dados.modo)){
   retorno='A situação mudou. Nenhum pedido foi enviado.';return
  }
  const r=await chamar('crise',{tipo,rev});
  if(r?.status===202){pedido={tipo,rev,inicio:Date.now()};retorno='Pedido enviado. Aguarde a confirmação do motor.'}
  else if(r?.status===409)retorno='A partida mudou ou já existe um pedido. Consulte a situação atual antes de tentar de novo.';
  else retorno='O pedido não foi aceito. Confira a situação da aldeia.'
 }catch{retorno='Não foi possível confirmar o envio. Confira o diário e o estado das crises antes de tentar de novo.'}
 finally{
  enviando=false;comandos();
  if(vista===tela&&dlg.open)abrir('crises');
  else if(retorno)mensagem(retorno);
  consultar()
 }
}
function exibir(){
 if(!vista)return;
 const p=dados&&buscar(vista.id),e=vista.evento;
 let titulo,html;
 if(vista.tipo==='ficha'&&p){titulo=p.nome;html=ficha(p)}
 else if(vista.tipo==='arvore'&&p){titulo='Árvore de '+p.nome;html=arvore(p)}
 else if(vista.tipo==='escolhas'){titulo='Escolhas individuais';html=escolhas()}
 else if(vista.tipo==='terra'){titulo=dados.regioes[e].nome;html=guia(e)}
 else if(vista.tipo==='observador'&&dados.observador){titulo='Diário do Observador';html=cronica()}
 else if(vista.tipo==='crises'&&dados.crises){titulo='Crises';html=crises()}
 else if(vista.tipo==='confirmar'&&dados.crises){titulo='Iniciar '+nomesCrises[e.tipo].toLowerCase()+'?';html=confirmarCrise(e)}
 else if(vista.tipo==='info'){titulo='Sobre o mundo';html=informar()}
 else if(e){titulo=mes(e.mes);html='<p>'+esc(e.texto)+'</p>'+relacao('Moradores',e.ids.map(buscar))}
 else {titulo='Registro indisponível';html='<p>Este registro não está mais disponível.</p>'}
 $('#tituloModal').textContent=titulo;
 preencher($('#conteudo'),html)
}
function abrir(tipo,id=null,evento=null){
 vista={tipo,id,evento};exibir();
 if(!dlg.open){origemModal=document.activeElement;dlg.showModal()}
 dlg.scrollTop=0;$('#fechar').focus({preventScroll:true});redesenhar()
}
function familias(grupo){
 const ids=new Set(grupo.map(p=>p.id));
 const unioes=casais.filter(p=>ids.has(p.id)||ids.has(p.par)).map(p=>{
  const q=buscar(p.par);
  return '<div class="familia"><strong>'+nome(p)+' e '+nome(q)+'</strong><div class="sub">'+vinculo(p)+' desde '+mes(p.desde)+(p.vinculo==='namoro'?' · '+(dados.mes-p.desde)+(dados.mes-p.desde===1?' mês':' meses'):'')+'</div><div class="vinculo">'+[p,q].map(r=>'<button data-arvore="'+esc(r.id)+'">'+nome(r)+'</button>').join('')+'</div></div>'
 }).join('');
 return '<div class="familia"><h3>Árvore familiar</h3><p>Namoros '+casais.filter(p=>p.vinculo==='namoro').length+' · Casamentos ativos '+casais.filter(p=>p.vinculo==='casamento').length+'</p><p class="sub">Para se casar, o par precisa de pelo menos 6 meses de namoro, amizade de 64 em 100 e interesse mútuo. Cada casal decide no seu tempo. Parentes próximos não formam casais.</p></div>'+
 (unioes||'<p class="quieto">Nenhum casal neste grupo.</p>')+
 '<div class="familia"><strong>Moradores registrados</strong><div class="sub">† indica quem já faleceu.</div><div class="vinculo">'+
 grupo.map(p=>'<button data-arvore="'+esc(p.id)+'">'+nome(p)+(vivo(p)?'':' · '+fmt(p.geracao)+'ª')+'</button>').join('')+'</div></div>'+
 '<div class="familia"><h3>Desde a fundação</h3><p class="sub">Casamentos '+fmt(dados.casamentos)+' · Nascimentos '+fmt(dados.nascimentos)+' · Falecimentos '+fmt(dados.obitos)+'</p></div>'
}
function listar(){
 if(!dados)return;
 let html;
 const fonte=aba==='familias'?dados.pessoas:aba==='jovens'?menores:vivos;
 filtro.hidden=aba==='historia'||(fonte.length<=tamanho&&!filtro.value);
 const termo=simplificar(filtro.value.trim());
 const [grupo,barra]=paginar(termo?fonte.filter(p=>simplificar(p.nome).includes(termo)):fonte);
 if(aba==='historia'){
  html=dados.noticias.map((e,i)=>'<button class="pessoa evento" data-ev="'+i+'"><span class="avatar">'+ico(noticia(e))+'</span><span class="texto"><small>'+mes(e.mes)+'</small>'+esc(e.texto)+'</span>'+ico('next')+'</button>').join('')||'<p class="quieto">Ainda não há notícias.</p>'
 }else if(termo&&!grupo.length)html='<p class="quieto">Nenhum nome encontrado.</p>';
 else if(aba==='familias')html=barra+familias(grupo);
 else {
  html=barra+(aba==='jovens'?'<p class="quieto">Menores de 18 anos <button data-todos>Ver todos</button></p>':'')+(grupo.map(p=>{
   const f=fichas.get(p.id);
   return '<button class="pessoa'+(destaque===p.id?' selecionada':'')+'" data-id="'+esc(p.id)+'">'+avatar(p)+'<span class="texto"><strong>'+nome(p)+'</strong> · '+idade(p)+'<small>'+lugar(p)+' · '+(['noite','madrugada'].includes(dados.horarios[p.continente].turno)?'Descanso noturno':f?.acao?acao(f):esc(p.atividade))+'</small></span>'+ico('next')+'</button>'
  }).join('')||'<p class="quieto">Nenhum morador neste grupo.</p>')
 }
 preencher(lista,html)
}
function trocarAba(k){
 aba=k;pagina=0;filtro.value='';
 const atual=aba==='jovens'?'moradores':aba;
 abas.forEach(b=>{
  b.setAttribute('aria-selected',String(b.dataset.tab===atual));
  b.tabIndex=b.dataset.tab===atual?0:-1
 });
 lista.setAttribute('aria-labelledby',atual);listar();lista.scrollTop=0
}

function periodo(){return dados?.demo?'1 ano a cada 6 min':'1 ano a cada 2 h e 24 min'}
function comandos(){
 if(!dados)return;
 const ritmo=dados.ritmo;
 $('#demo').hidden=!dados.demo;
 $('#velocidade').textContent=bloqueio()?modos[dados.modo]:'Tempo da aldeia · '+ritmo+'×';
 $('#passagem').textContent=dados.modo==='fim'?'O diário e as famílias continuam disponíveis.':periodo();
 $('#ritmo').innerHTML=ico('clock')+esc(modos[dados.modo])+(['ativo','lento'].includes(dados.modo)?'<span class="passagem">'+esc(ritmo)+'×</span>':'')
}
function mensagem(texto){$('#aviso').textContent=texto}
function conexao(ok){
 online=ok;
 $('#conexao').classList.toggle('online',ok);
 $('#conexao').textContent=ok?'Ao vivo':'Sem conexão';
 $('#erro').hidden=ok;
 $('#erro').textContent=ok?'':(dados?'Mostrando a última leitura. ':'Não foi possível carregar a ilha. ')+'Nova tentativa em 5 segundos.';
 if(!dados&&!ok)lista.innerHTML='<p class="quieto">Aguardando conexão com a aldeia.</p>';
 comandos();redesenhar();
 if(vista?.tipo==='crises'||vista?.tipo==='confirmar')exibir()
}
function atualizar(estado){
 const parcial=estado._relogio===true;
 if(parcial){
  if(!dados?.foto||dados.foto!==estado.foto){if(dados)delete dados.foto;throw Error('Leitura incompleta')}
  estado={...dados,...estado};delete estado._relogio
 }
 if(!Number.isSafeInteger(estado.rev)||!Array.isArray(estado.pessoas)||!Array.isArray(estado.fichas)||!Array.isArray(estado.noticias)||!Number.isFinite(estado.utc)||![10,240].includes(estado.ritmo)||estado.regioes?.length!==7||estado.horarios?.length!==7)throw Error('Estado indisponível');
 if(dados&&estado.rev<dados.rev)return;
 dados=estado;
 if(pedido&&(dados.crises?.pendente||dados.rev>pedido.rev)){pedido=null;retorno='';mensagem('')}
 else if(pedido&&Date.now()-pedido.inicio>35000){
  pedido=null;retorno='O motor não confirmou o pedido no prazo. Confira o diário antes de tentar de novo.';mensagem(retorno)
 }
 if(!parcial){
  indice=new Map(dados.pessoas.map(p=>[p.id,p]));
  fichas=new Map(dados.fichas.map(f=>[f.id,f]));
  vivos=dados.pessoas.filter(vivo);
  casais=vivos.filter(p=>p.par>p.id&&buscar(p.par)&&vivo(buscar(p.par)));
  menores=vivos.filter(p=>p.idade<18);
  if(!vivos.some(p=>p.id===destaque))destaque=null;
  descendentes=new Map();
  for(const p of dados.pessoas)for(const id of p.pais){
   if(!descendentes.has(id))descendentes.set(id,[]);
   descendentes.get(id).push(p)
  }
 }
 $('#quando').dateTime=new Date(dados.utc).toISOString();
 $('#quando').textContent=horario.format(dados.utc)+' · Brasília';
 $('#quando').title=data.format(dados.utc)+' · Brasília';
 const estacao=['Primavera','Verão','Outono','Inverno'][dados.ecologia?.estacao];
 $('#date').textContent=mes(dados.mes)+(estacao?' · '+estacao:'');
 $('#observador').disabled=!dados.observador;
 $('#crises').disabled=!dados.crises;
 $('#dia').textContent=fmt(dados.dia)+(dados.dia===1?' dia concluído':' dias concluídos');
 if(parcial){if(vista)exibir();listar();conexao(true);return}
 $('#total').textContent=vivos.length;$('#pares').textContent=casais.length;$('#kids').textContent=menores.length;
 const ultima=dados.noticias[0];
 $('#msg').hidden=!ultima;
 if(ultima)$('#msg').innerHTML=ico(noticia(ultima))+'<span>'+esc(ultima.texto)+'</span>'+ico('next');
 $('#guia').disabled=$('#ritmo').disabled=$('#escolhas').disabled=false;
 const n=dados.fichas.filter(f=>f.acao).length,buscas=dados.fichas.filter(trilha);
 $('#resumo').textContent=dados.modo==='fim'?'O ciclo da ilha terminou. Consulte as fichas e o diário da aldeia.':
  dados.dia===dados.inicio?'As lembranças começam vazias. As primeiras escolhas serão feitas no dia '+fmt(dados.inicio+1)+' da aldeia.':
  n?('Dia '+fmt(dados.dia)+' · '+n+(n===1?' decisão individual. ':' decisões individuais. ')+(buscas.length?fmt(buscas.filter(f=>f.sucesso).length)+' de '+buscas.length+(buscas.length===1?' busca com alimento.':' buscas com alimento.'):'Nenhuma busca por alimento.')):'Nenhuma decisão individual registrada neste dia.';
 territorios();listar();exibir();conexao(true)
}
async function chamar(caminho,corpo){
 const controlador=new AbortController();
 const limite=setTimeout(()=>controlador.abort(),12000);
 try{
  const op={signal:controlador.signal,cache:'no-store',credentials:'same-origin',redirect:'error'};
  if(caminho==='estado'&&typeof dados?.foto==='string'&&dados.foto.length<=50)op.headers={'X-Foto':dados.foto};
  if(corpo)Object.assign(op,{method:'POST',headers:{'Content-Type':'application/json','X-Origem':'painel'},body:JSON.stringify(corpo)});
  const r=await fetch('/api/'+caminho,op);
  return {status:r.status,ok:r.ok,estado:r.status===200?await r.json():null}
 }finally{clearTimeout(limite)}
}
// Uma leitura por vez. Uma ação aguarda a leitura em curso e mantém a revisão vista no clique.
function consultar(){
 if(lendo||enviando)return;
 $('#atualizar').setAttribute('aria-busy','true');
 lendo=(async()=>{
  try{
   const r=await chamar('estado');
   if(!r)return;
   if(!r.ok)throw Error('Falha na leitura');
   atualizar(r.estado)
  }catch{conexao(false)}
  finally{lendo=null;$('#atualizar').removeAttribute('aria-busy')}
 })()
}
$('#atualizar').onclick=consultar;
$('#guia').onclick=()=>abrir('terra',null,0);
$('#observador').onclick=()=>{paginaEscolhas=0;abrir('observador')};
$('#crises').onclick=()=>abrir('crises');
$('#ritmo').onclick=$('#info').onclick=()=>abrir('info');
$('#msg').onclick=()=>abrir('evento',null,dados.noticias[0]);
$('#escolhas').onclick=()=>{paginaEscolhas=0;abrir('escolhas')};
$('#fechar').onclick=()=>dlg.close();
$('#seguir').onclick=()=>{destaque=null;listar();redesenhar();$('#ritmo').focus({preventScroll:true})};
$('#seguir').title='Remover destaque do mapa';
$$('[data-tab]').forEach(b=>b.onclick=()=>trocarAba(b.dataset.tab));
$('.tabs').onkeydown=e=>{
 const i=abas.indexOf(e.target);
 const j=({ArrowLeft:(i+abas.length-1)%abas.length,ArrowRight:(i+1)%abas.length,Home:0,End:abas.length-1})[e.key];
 if(Number.isInteger(j)){e.preventDefault();abas[j].focus();trocarAba(abas[j].dataset.tab)}
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if('pagina' in a){
  if(dlg.contains(b)){paginaEscolhas+=+a.pagina;exibir();dlg.scrollTop=0}
  else {pagina+=+a.pagina;listar();lista.scrollTop=0}
 }else if('terra' in a)abrir('terra',null,+a.terra);
 else if('revisar' in a&&vista?.tipo==='crises'&&disponivel(a.revisar))abrir('confirmar',null,{tipo:a.revisar,rev:dados.rev});
 else if('cancelar' in a&&!enviando)abrir('crises');
 else if('confirmar' in a)intervir();
 else if('id' in a)abrir('ficha',+a.id);
 else if('arvore' in a)abrir('arvore',+a.arvore);
 else if('ev' in a)abrir('evento',null,dados.noticias[+a.ev]);
 else if('localizar' in a){destaque=+a.localizar;dlg.close();listar();redesenhar();$('#map').scrollIntoView({block:'center'});$('#seguir').focus({preventScroll:true})}
 else if('voltar' in a)abrir('escolhas');
 else if('todos' in a){trocarAba('moradores');$('#moradores').focus()}
});
dlg.addEventListener('close',()=>{
 vista=null;redesenhar();
 if((document.activeElement===document.body||dlg.contains(document.activeElement))&&origemModal&&!origemModal.isConnected){
  const equivalente=[...lista.querySelectorAll('button')].find(b=>b.outerHTML===origemModal.outerHTML||
   (b.dataset.ev===undefined&&JSON.stringify(b.dataset)===JSON.stringify(origemModal.dataset)));
  (equivalente||lista).focus({preventScroll:true})
 }
 origemModal=null
});
dlg.addEventListener('click',e=>{
 if(e.target===dlg){
  const r=dlg.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
 }
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)consultar()});
window.addEventListener('online',consultar);
window.addEventListener('pageshow',e=>{if(e.persisted)location.replace('/')});
consultar();
setInterval(consultar,5000);
})();
