/* ØRIGEM • A ilha. Um passo equivale a um mês. Não consulta relógio, rede ou armazenamento. */
(function (g) {
  "use strict";
  const HISTORICO = 96;
  const nomes = {
    F: "Ana Lia Rosa Iara Nina Dora Inês Clara Eva Bia Tainá Lúcia Mara Olívia Cora Júlia Mel Dalva Aline Zélia Elza Lua Malu Flora Elisa Nádia Raquel Iracema Leda Rita Vânia Íris Isa Celina Bruna Joana Marta Alana Helena Sara".split(" "),
    M: "Caio Rui Bento Davi Tom Vicente Noel Luan Gil João Léo Tiago Zeca Nilo Yuri Rael Pedro Otávio Hugo Gabriel André Marcos Ari Bruno Luís César Ivan Elias Ítalo Levi Lucas Miguel Moacir Ivo Daniel Paulo Nuno Dário Artur Abel".split(" ")
  };
  const oficios = [
    ["Agricultora", "Agricultor", "Cuidando da horta", "Colhendo feijão"],
    ["Pescadora", "Pescador", "Pescando no rio", "Remendando uma rede"],
    ["Ceramista", "Ceramista", "Modelando o barro", "Pintando potes"],
    ["Apicultora", "Apicultor", "Colhendo mel", "Cultivando flores"],
    ["Carpinteira", "Carpinteiro", "Construindo uma canoa", "Reparando uma cobertura"],
    ["Artesã", "Artesão", "Tecendo cestos", "Preparando fibras"],
    ["Padeira", "Padeiro", "Assando pão", "Moendo o milho"],
    ["Jardineira", "Jardineiro", "Regando as mudas", "Plantando temperos"]
  ];
  // Gerador local. O estado serializado inclui o próximo passo do sorteio.
  function sorte(s) {
    let n = s.rng = (s.rng + 0x6d2b79f5) >>> 0;
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  }
  const escolher = (s, a) => a[Math.floor(sorte(s) * a.length)];
  const vivos = s => s.pessoas.filter(p => p.morte === null);
  const idade = (s, p) => Math.floor(((p.morte === null ? s.mes : p.morte) - p.nascimento) / 12);
  const lar = (s, p) => p.casa;
  const trabalho = p => oficios[p.talento][p.sexo === "F" ? 0 : 1];
  function atividade(s, p) {
    if (p.morte !== null) return "Na memória da aldeia";
    const a = idade(s,p), q = (s.mes + p.id * 3) % 12;
    if (a < 3) return "Com a família";
    if (a < 12) return q % 2 ? "Brincando ao ar livre" : "Observando os adultos";
    if (a < 18) return q % 2 ? "Aprendendo um ofício" : "Estudando";
    if (q === 0) return "Trocando alimentos";
    if (q === 4) return "Conversando com vizinhos";
    if (q === 7 || a > 72 && q % 3 === 0) return "Descansando em casa";
    if (a > 59 && q % 2 === 1) return "Ensinando um ofício";
    return oficios[p.talento][2 + (q % 2)];
  }
  function evento(s,tipo,texto,...ids) {
    const novo={mes:s.mes,tipo,texto,ids};
    s.eventos.unshift(novo);
    if (s.eventos.length > HISTORICO) s.eventos.length = HISTORICO;
    return novo;
  }
  const casasIniciais=()=>Array.from({length:8},()=>({estoque:4,capacidade:12,desgaste:0,abrigo:4,continente:0}));
  const terras=["Cedro","Campos do Oeste","Montanhas do Norte","Floresta do Sudoeste",
    "Dunas do Leste","Porto do Sudeste","Vulcão do Noroeste"];
  // Uma casa inteira leva a própria reserva. Cada nova região exige mais um
  // abrigo de crescimento além dos oito fundadores e lotação real no centro.
  function expandir(s,grupo,lotacao,indice,registrar) {
    const destino=1+Math.max(...s.casas.map(c=>c.continente??0));
    if(destino>=terras.length||grupo.length<8+4*destino)return;
    const adultos=new Set(),fixas=new Set();
    for(const p of grupo){
      if(idade(s,p)>=18)adultos.add(p.casa);
      else for(const id of p.pais){
        const q=indice.get(id);
        if(q?.morte===null&&q.casa!==p.casa){fixas.add(q.casa);fixas.add(p.casa)}
      }
    }
    const centro=[...adultos].filter(i=>!s.casas[i].continente);
    if(centro.length<2)return;
    const i=centro.sort((a,b)=>lotacao[b]-lotacao[a]||a-b)
      .find(k=>!fixas.has(k)&&lotacao[k]>=s.casas[k].abrigo);
    if(i===undefined)return;
    s.casas[i].continente=destino;
    const chefe=grupo.find(p=>p.casa===i&&idade(s,p)>=18);
    registrar("migracao","Os "+lotacao[i]+" moradores da casa "+(i+1)+
      " partiram de Cedro e fundaram uma comunidade em "+terras[destino]+".",chefe.id);
  }
  function pessoa(s,nome,sexo,nascimento,casa,talento,pais=[]) {
    const p = {id:s.proximo++,nome,sexo,nascimento,morte:null,casa,talento,
      pais:pais.map(q=>q.id), geracao:1+Math.max(0,...pais.map(q=>q.geracao)),
      par:null,vinculo:null,desde:null,livreEm:0,filhos:0,ultimoFilho:null,
      abertura:0.55 + sorte(s)*0.45,interesse:Math.floor(sorte(s)*4),
      sociavel:0.4+sorte(s)*0.6,amizades:{},confianca:{}};
    p.oficio = nascimento === s.mes ? "Criança" : trabalho(p);
    s.pessoas.push(p);
    return p;
  }
  function criar(semente=42) {
    const s = {versao:1,semente:semente>>>0,rng:semente>>>0,mes:0,pessoas:[],eventos:[],proximo:1,
      nascimentos:0,casamentos:0,obitos:0,casas:casasIniciais()};
    const fundadores = [["Lia","F",22],["Caio","M",25],["Iara","F",23],["Rui","M",29],
      ["Rosa","F",28],["Bento","M",24],["Ana","F",21],["Davi","M",26]];
    for(const [i,[nome,sexo,anos]] of fundadores.entries())
      pessoa(s,nome,sexo,-anos*12-Math.floor(sorte(s)*12),i,i);
    evento(s,"fundacao","Oito moradores chegaram à ilha e fundaram a aldeia.",...s.pessoas.map(p=>p.id));
    return s;
  }
  // Ancestrais em linha direta, irmãos, meio-irmãos, tios e primos de primeiro grau.
  function parentes(a,b,indice) {
    function familia(p) {
      const ids = new Set(p.pais);
      for (const i of p.pais) for (const j of indice.get(i)?.pais || []) ids.add(j);
      return ids;
    }
    function descende(p,id) {
      const fila = p.pais.slice(), vistos = new Set();
      while (fila.length) {
        const k = fila.pop();
        if (k === id) return true;
        if (!vistos.has(k)) { vistos.add(k); fila.push(...(indice.get(k)?.pais || [])); }
      }
      return false;
    }
    const x=familia(a), y=familia(b);
    return [...x].some(k=>y.has(k)) || descende(a,b.id) || descende(b,a.id);
  }
  // Vínculos já conhecidos entre duas famílias. Os irmãos de um casal
  // continuam livres para se relacionar. Conhecer círculos diferentes
  // favorece o interesse por pessoas novas, sem garantir reciprocidade.
  function vizinhanca(grupo,indice) {
    const rede=new Map();
    function juntar(i,j){
      if(!rede.has(i))rede.set(i,new Set());
      rede.get(i).add(j)
    }
    function uniao(a,b){
      if(!a||!b)return;
      for(const i of a.pais)for(const j of b.pais){juntar(i,j);juntar(j,i)}
    }
    for(const p of grupo){
      if(p.par>p.id)uniao(p,indice.get(p.par));
      if(p.pais.length===2)uniao(indice.get(p.pais[0]),indice.get(p.pais[1]))
    }
    return (a,b)=>a.pais.some(i=>b.pais.some(j=>rede.get(i)?.has(j)))
  }
  function aptos(s,a,b,indice){
    return !!(a&&b&&a!==b&&a.morte===null&&b.morte===null&&a.sexo!==b.sexo&&
      a.abertura>0&&b.abertura>0&&idade(s,a)>=18&&idade(s,b)>=18&&
      a.par===b.id&&b.par===a.id&&a.vinculo===b.vinculo&&a.desde===b.desde&&
      (a.vinculo==='namoro'||a.vinculo==='casamento')&&!parentes(a,b,indice))
  }
  function ligar(a,b,n) {
    a.amizades[b.id] = b.amizades[a.id] = Math.max(0,Math.min(100,Math.round(n)));
  }
  function podarConfianca(p) {
    const c=p.confianca, ids=Object.keys(c);
    if(ids.length<=12)return;
    ids.sort((i,j)=>Math.abs(c[j])-Math.abs(c[i]) || i-j);
    for(let k=12;k<ids.length;k++)delete c[ids[k]];
  }
  function bonus(a,b,op) {
    if(op.partilha===false)return 0;
    const x=a.confianca[b.id]||0,y=b.confianca[a.id]||0;
    if(x<=-15||y<=-15)return null;
    return .001*Math.max(0,x+y);
  }
  // Fluxo mensal separado do gerador social. O par ordenado (i,j) sorteia
  // um único decaimento. j=0, que não é um ID, fica reservado à nutrição.
  function sorteMensal(s,i,j) {
    let x=0x6d2b79f5^s.semente^Math.imul(s.mes,0x9e3779b1)^Math.imul(i,0x85ebca6b)^Math.imul(j,0xc2b2ae35);
    x=Math.imul(x^(x>>>16),0x7feb352d);
    x=Math.imul(x^(x>>>15),0x846ca68b);
    return ((x^(x>>>16))>>>0)/4294967296;
  }
  function separar(s,p,tempo) {
    p.par=null; p.vinculo=null; p.desde=null; p.livreEm=s.mes+tempo;
  }
  // Em grupos maiores, cada pessoa preserva os vínculos familiares,
  // os laços fortes recíprocos e encontra vizinhos e círculos rotativos.
  function circulos(grupo,indice,mes,op) {
    const n=grupo.length;
    if(n<=25) return null;
    const rede=new Map(grupo.map(p=>[p.id,new Set()]));
    function ligar(a,b) {
      if(a!==b && rede.has(b)) {
        rede.get(a).add(b);
        rede.get(b).add(a);
      }
    }
    const fortes=new Map();
    for(let i=0;i<n;i++) {
      const a=grupo[i], id=a.id;
      for(const pai of a.pais) ligar(id,pai);
      if(a.par) ligar(id,a.par);
      // Dois novos deslocamentos a cada três anos. Os encontros se repetem
      // por tempo suficiente para que uma relação possa se formar.
      const giro=4+2*Math.floor(mes/36);
      for(const passo of [1,2,3,giro,giro+1]) ligar(id,grupo[(i+passo)%n].id);
      const amigos=Object.keys(a.amizades).map(Number)
        .filter(k=>rede.has(k)&&a.amizades[k]>=38)
        .sort((x,y)=>a.amizades[y]-a.amizades[x]).slice(0,6);
      fortes.set(id,amigos);
      for(const k of amigos) if(fortes.get(k)?.includes(id)) ligar(id,k);
    }
    // Os mutirões reúnem adultos de dois ofícios por ano. A rotação dos
    // turnos não usa sexo, família, estado civil, amizade ou intenção de ter filhos.
    if(op.mutirao!==false){
      const ano=Math.floor(mes/12),equipes=[[],[],[],[]];
      for(const p of grupo)if(mes-p.nascimento>=216)
        equipes[(p.talento^(p.talento>=4?ano%4:0))&3].push(p);
      for(const e of equipes){
        const ordem=p=>Math.imul(p.id^(ano+1),0x9e3779b1)>>>0;
        e.sort((a,b)=>ordem(a)-ordem(b));
        for(let i=0;i<e.length;i++)for(let j=1;j<=Math.min(2,e.length-1);j++)
          ligar(e[i].id,e[(i+j)%e.length].id)
      }
    }
    if(op.praca!==false){
      const livres=grupo.filter(p=>p.par===null&&mes>=p.livreEm&&mes-p.nascimento>=216);
      const turno=Math.floor(mes/24);
      const ordem=p=>Math.imul(p.id^Math.imul(turno+1,0x27d4eb2d),0x9e3779b1)>>>0;
      livres.sort((a,b)=>ordem(a)-ordem(b));
      for(let i=0;i<livres.length;i++)for(let j=1;j<=Math.min(3,livres.length-1);j++)
        ligar(livres[i].id,livres[(i+j)%livres.length].id)
    }
    for(const p of grupo) {
      const vizinhos=rede.get(p.id);
      rede.set(p.id,[...vizinhos].filter(k=>k>p.id).map(k=>indice.get(k)));
    }
    return rede;
  }
  // A lista de encontros não é um arquivo de amizades. Só a interação
  // realizada no passo social isenta o laço do sorteio de afastamento.
  function manutencao(s,atuais,indice,encontros) {
    for(const p of atuais) {
      const i=p.id;
      for(const k in p.confianca)if(indice.get(+k)?.morte!==null)delete p.confianca[k];
      podarConfianca(p);
      // Garante a entrada dos parentes mesmo em partidas antigas que
      // perderam o laço. Zero não recria intimidade da qual não há registro.
      for(const k of p.pais) {
        const pai=indice.get(k);
        if(pai?.morte===null && p.amizades[k]===undefined)ligar(p,pai,0);
      }
      if(p.par!==null && p.amizades[p.par]===undefined)ligar(p,indice.get(p.par),0);
      for(const k in p.amizades) {
        const j=+k, q=indice.get(j);
        if(q?.morte!==null){delete p.amizades[k];continue}
        if(j<=i)continue;
        if(p.amizades[k]>0 && !encontros.get(i)?.has(j) && q.nascimento!==s.mes &&
          p.nascimento!==s.mes && sorteMensal(s,i,j)<.25)ligar(p,q,p.amizades[k]-1);
      }
    }
    podarAmizades(atuais,indice);
  }
  // Cada par ocupa uma vaga nos dois lados. Seleciona por nota decrescente
  // (empate em ordem de cadastro). Se o outro já tiver 24 laços mais
  // fortes, a vaga segue livre para a próxima amizade. Pais, filhos e par
  // são preservados sem gastar vagas. Uma só visita por aresta.
  function podarAmizades(atuais,indice) {
    const notas=atuais.length>25?[]:null;
    for(const p of atuais) {
      for(const k in p.amizades) {
        const j=+k;
        if(j<=p.id)continue;
        const q=indice.get(j), n=p.amizades[k];
        if(p.par===j || p.pais.includes(j) || q.pais.includes(p.id))continue;
        if(n===0){delete p.amizades[k];delete q.amizades[p.id];continue}
        if(notas)(notas[n]??=[]).push(p,q);
      }
    }
    if(!notas)return;
    const usados=new Map();
    for(let n=100;n>0;n--) {
      const pares=notas[n];
      if(!pares)continue;
      for(let k=0;k<pares.length;k+=2) {
        const p=pares[k],q=pares[k+1], a=usados.get(p)||0,b=usados.get(q)||0;
        if(a===24||b===24){delete p.amizades[q.id];delete q.amizades[p.id]}
        else {usados.set(p,a+1);usados.set(q,b+1)}
      }
    }
  }
  function mes(s,mentes={},ecologia,op={}) {
    const saude=p=>mentes[p.id]?.saude??100;
    const registrar=(tipo,texto,...ids)=> {
      const e=evento(s,tipo,texto,...ids);
      op.evento?.(e);
    };
    s.mes++;
    if(ecologia)ecologia.estacao=Math.floor((s.mes%12)/3);
    const indice=new Map(s.pessoas.map(p=>[p.id,p])),antesDoMes=vivos(s);
    for (const p of antesDoMes) {
      const anos=idade(s,p), h=saude(p);
      const porIdade=anos>=64 && (anos>=95 || sorte(s)<.0016*Math.pow(1.13,anos-64));
      if (porIdade || (h<25 && sorteMensal(s,p.id,0)<.04*(25-h)/25)) {
        p.morte=s.mes; p.continente=s.casas[p.casa].continente??0; s.obitos++; p.amizades={};p.confianca={};
        const q=indice.get(p.par), viuvo=p.vinculo==="casamento";
        if (q) separar(s,q,12);
        separar(s,p,0);
        const e=evento(s,"falecimento",p.nome+" faleceu aos "+anos+" anos"+
          (porIdade?".":" por colapso nutricional.")+(viuvo?" "+q.nome+" ficou de luto.":""),p.id,...(q?[q.id]:[]));
        e.fatos={causa:porIdade?"idade":"nutricao"};
        op.evento?.(e);
        continue;
      }
      if (s.mes-p.nascimento===144) p.oficio="Aprendiz";
      if (s.mes-p.nascimento===216) {
        const tutores=p.pais.map(i=>indice.get(i)).filter(q=>q && q.morte===null);
        const tutor=tutores.length && sorte(s)<0.62 ? escolher(s,tutores):null;
        if(tutor) p.talento=tutor.talento;
        p.oficio=trabalho(p);
        registrar("maioridade",p.nome+" completou 18 anos e escolheu o ofício de "+p.oficio.toLowerCase()+(tutor?", aprendido com "+tutor.nome:"")+".",p.id,...(tutor?[tutor.id]:[]));
      }
    }
    const grupo=vivos(s);
    // Encontros durante o trabalho e o tempo livre, com sorteio entre possíveis pares.
    const proximos=vizinhanca(grupo,indice);
    const pares=[], rede=circulos(grupo,indice,s.mes,op), encontros=new Map();
    for (let i=0;i<grupo.length;i++) for (const b of rede?rede.get(grupo[i].id):grupo.slice(i+1)) {
      const a=grupo[i], x=idade(s,a), y=idade(s,b);
      if (Math.min(x,y)<4) continue;
      const afinidade = (a.interesse===b.interesse?1:0)+(a.talento===b.talento?1:0);
      const intimo = a.par===b.id || a.pais.includes(b.id) || b.pais.includes(a.id);
      const conterraneos = Math.abs(x-y)<9;
      const chance = (intimo ? .9 : (.20+.14*conterraneos+.1*afinidade)*(a.sociavel+b.sociavel));
      const antes=a.amizades[b.id]||0;
      if (sorte(s)<chance) {
        const i=Math.min(a.id,b.id), j=Math.max(a.id,b.id);
        if(!encontros.has(i))encontros.set(i,new Set());
        encontros.get(i).add(j);
        const ganho = sorte(s)<.11 ? -5 : 4+afinidade+Math.floor(sorte(s)*6);
        const amizade=antes+ganho;
        ligar(a,b,amizade);
        if (antes<38 && amizade>=38 && !intimo && s.mes%2===0 && sorte(s)<.31)
          registrar("amizade",a.nome+" e "+b.nome+" fizeram amizade "+escolher(s,["ao trocar alimentos.","à beira do rio.","durante a colheita.","ao ar livre."]),a.id,b.id);
      }
      if (Math.min(x,y)<18 || a.sexo===b.sexo || a.par!==null || b.par!==null ||
          Math.max(a.livreEm,b.livreEm)>s.mes || Math.abs(x-y)>16 ||
          (a.amizades[b.id]||0)<42 || parentes(a,b,indice)) continue;
      if(!(a.abertura>0&&b.abertura>0))continue;
      const extra=bonus(a,b,op),repetida=proximos(a,b);
      const interesse=repetida?.8:1;
      if (extra!==null && sorte(s)<interesse*(a.abertura*(.28+.08*afinidade)+extra) && sorte(s)<interesse*(b.abertura*(.35+.1*afinidade)+extra))
        pares.push([a,b,a.amizades[b.id]+10*afinidade+20*sorte(s)-(repetida?5:0)]);
    }
    for (const [a,b] of pares.sort((x,y)=>y[2]-x[2])) {
      if (a.par!==null || b.par!==null) continue;
      a.par=b.id; b.par=a.id;
      a.vinculo=b.vinculo="namoro"; a.desde=b.desde=s.mes;
      registrar("namoro",a.nome+" e "+b.nome+" começaram a namorar.",a.id,b.id);
    }
    const casas=Array(8).fill(0), usados=new Set();
    for(const p of grupo) {casas[p.casa]++; usados.add(p.nome)}
    // As casas ocupadas podem organizar turnos de cuidado quando há espaço
    // livre e mais de quatro adultos por menor. Só conta como apoio uma
    // pessoa em idade de ensinar ofícios (60 a 74), experiente e próxima.
    const menores=grupo.reduce((n,p)=>n+Number(idade(s,p)<18),0);
    const vagas=s.casas.reduce((n,c,k)=>n+(casas[k]?c.abrigo-casas[k]:0),0);
    const turnos=vagas>0&&grupo.length>5*menores&&op.turnos!==false?
      grupo.filter(p=>p.filhos>0&&idade(s,p)>=60&&idade(s,p)<75&&saude(p)>=65&&
        (s.casas[p.casa].inseguranca||0)<.35):[];
    function cuidador(a,b){
      return turnos.findIndex(p=>p!==a&&p!==b&&
        s.casas[p.casa].continente===s.casas[a.casa].continente&&
        ((p.amizades[a.id]||0)>=38||(p.amizades[b.id]||0)>=38)&&
        bonus(p,a,op)!==null&&bonus(p,b,op)!==null)
    }
    for(const a of grupo) {
      if (a.sexo!=="F" || a.par===null) continue;
      const b=indice.get(a.par), duracao=s.mes-a.desde;
      if(!aptos(s,a,b,indice))continue;
      if (a.vinculo==="namoro") {
        const extra=bonus(a,b,op);
        if (duracao>=3 && sorte(s)<.012) {
          separar(s,a,6); separar(s,b,6); ligar(a,b,26);
          registrar("separacao",a.nome+" e "+b.nome+" terminaram o namoro.",a.id,b.id);
        } else if (extra!==null && duracao>=6 && a.amizades[b.id]>=64 && sorte(s)<.24*a.abertura*b.abertura+extra) {
          a.vinculo=b.vinculo="casamento"; a.desde=b.desde=s.mes;
          const casa=[a.casa,b.casa,...casas.keys()].find(k=>casas[k]===Math.min(...casas));
          // Filhos dependentes acompanham o responsável em novas uniões.
          if(a.filhos||b.filhos)for(const p of grupo)
            if(idade(s,p)<18&&(p.pais.includes(a.id)||p.pais.includes(b.id))){
              casas[p.casa]--; casas[casa]++; p.casa=casa;
            }
          casas[a.casa]--; casas[b.casa]--; casas[casa]+=2;
          a.casa=b.casa=casa; s.casamentos++;
          registrar("casamento",a.nome+" e "+b.nome+" se casaram e foram morar na casa "+(casa+1)+".",a.id,b.id);
        }
      } else if (bonus(a,b,op)!==null&&
                 idade(s,a)<=42 && idade(s,b)<60 && duracao>=9 &&
                 (a.ultimoFilho===null || s.mes-a.ultimoFilho>=24) && (op.familia!==false||a.filhos<4)) {
        const casa=s.casas[a.casa];
        const fatorNutricao=Math.min(1,(saude(a)+saude(b))/160);
        const fatorReserva=op.gradual===false?(casa.estoque>=2?1:.35):.35+.65*Math.min(1,casa.estoque/casas[a.casa]);
        const fatorAbrigo=casas[a.casa]<=casa.abrigo?1:.45;
        // A disposição do casal varia com a abertura de ambos, a idade e a
        // responsabilidade pelos filhos. Não se consulta o tamanho da aldeia.
        const base=op.familia===false?[.10,.058,.03,.012][a.filhos]:
          .11*Math.pow(.72,a.filhos)*(.60+.25*(a.abertura+b.abertura))*
          (1-.065*Math.max(0,idade(s,a)-34));
        // A reserva de uma safra boa não apaga meses de escassez. A
        // decisão continua possível mesmo depois de um período difícil.
        const seguranca=1-.8*(casa.inseguranca||0);
        // A experiência reduz a carga de cuidados para quem já tem filhos.
        const amparo=(1-(casa.inseguranca||0))*Math.max(0,1-casa.desgaste/100);
        const pressao=(casa.inseguranca||0)*Math.min(1,Math.max(0,casas[a.casa]-4)/2);
        const apoio=(1+amparo*Math.min(a.filhos,3)*.55)*(1-.9*pressao);
        // Um turno reduz parte da carga percebida. Não cria provisões,
        // não altera a escolha de parceiro e não duplica o sorteio.
        const turno=cuidador(a,b);
        const ajuda=turno<0?1:1+.5*amparo;
        if(sorte(s)>=base*apoio*fatorNutricao*fatorReserva*fatorAbrigo*seguranca*ajuda)continue;
        if(turno>=0)turnos.splice(turno,1);
        const sexo=sorte(s)<.5?"F":"M";
        const livres=nomes[sexo].filter(n=>!usados.has(n));
        const nome=livres.length?escolher(s,livres):escolher(s,nomes[sexo])+" "+s.proximo;
        usados.add(nome);
        const filho=pessoa(s,nome,sexo,s.mes,a.casa,Math.floor(sorte(s)*oficios.length),[a,b]);
        indice.set(filho.id,filho);
        casas[a.casa]++;
        a.filhos++; b.filhos++; a.ultimoFilho=b.ultimoFilho=s.mes;
        ligar(a,filho,80); ligar(b,filho,80);
        s.nascimentos++;
        registrar("nascimento","Nasceu "+filho.nome+", "+(sexo==="F"?"filha":"filho")+" de "+a.nome+" e "+b.nome+".",filho.id,a.id,b.id);
      }
    }
    if(s.mes%12===6 && grupo.some(p=>idade(s,p)>=18)) {
      const autor=escolher(s,grupo.filter(p=>idade(s,p)>=18));
      registrar("safra",autor.nome+" "+escolher(s,["organizou a festa da colheita.","dividiu sementes entre vizinhos.","reuniu vizinhos para cuidar da horta.","preparou a terra para o cultivo."]),autor.id);
    }
    const reparo=Array(8).fill(0);
    for(const p of grupo)if(p.talento===4 && idade(s,p)>=18 && saude(p)>=65)reparo[p.casa]=2;
    for(const [i,casa] of s.casas.entries()){
      const excesso=Math.max(0,casas[i]-casa.abrigo);
      casa.desgaste=Math.min(100,Math.max(0,casa.desgaste+excesso-reparo[i]));
    }
    // Remove amizades encerradas e arquiva registros antigos, preservando a árvore dos vivos.
    const atuais=vivos(s), ativos=new Set(atuais.map(p=>p.id));
    if(atuais.length>antesDoMes.length)expandir(s,atuais,casas,indice,registrar);
    manutencao(s,atuais,indice,encontros);
    if(s.pessoas.length>128) {
      const manter=new Set([...ativos,...s.eventos.flatMap(e=>e.ids)]);
      for(const p of atuais) for (const id of p.pais) {
        manter.add(id);
        for(const avo of indice.get(id)?.pais||[]) manter.add(avo);
      }
      // Manter os elos intermediários até o morador mais velho, para
      // continuar detectando toda a linha direta após arquivar falecidos.
      let limite=s.mes;
      for(const p of atuais)limite=Math.min(limite,p.nascimento);
      const fila=[...ativos];
      for(const id of fila)for(const pai of indice.get(id)?.pais||[]){
        const p=indice.get(pai);
        if(p&&p.nascimento>=limite&&!ativos.has(pai)){
          ativos.add(pai);manter.add(pai);fila.push(pai)
        }
      }
      s.pessoas=s.pessoas.filter(p=>manter.has(p.id));
    }
    return s;
  }
  g.Ilha={criar,mes,parentes,aptos,vivos,idade,atividade,lar,ligar,evento,casasIniciais,podarConfianca,podarAmizades};
})(globalThis);
