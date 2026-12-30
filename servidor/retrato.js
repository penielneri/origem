/* Apenas dados do observador. Não expõe as tabelas de aprendizado ou o gerador. */
globalThis.retrato=function(d,s,utc,modo,livre,anterior){
 const vivos=Ilha.vivos(s),porId=new Map(vivos.map(p=>[p.id,p]));
 const casas=s.casas.map(({estoque,capacidade,abrigo,desgaste,continente=0})=>({estoque,capacidade,abrigo,desgaste,continente,lotacao:0}));
 for(const p of vivos) casas[p.casa].lotacao++;
 const ecologia={estacao:d.ecologia.estacao};
 const pessoas=s.pessoas.map(p=>{
  const {id,nome,sexo,nascimento,morte,geracao,par,vinculo,desde,pais,oficio,amizades}=p;
  const amigos=Object.keys(amizades).map(Number).filter(i=>amizades[i]>=38&&i!==par&&
    !pais.includes(i)&&porId.has(i)&&!porId.get(i).pais.includes(id))
    .sort((a,b)=>amizades[b]-amizades[a]).slice(0,6);
  const continente=morte===null?casas[p.casa].continente:p.continente??0;
  return {id,nome,sexo,perfil:Heranca.retrato(d,s,p),idade:Ilha.idade(s,p),lar:Ilha.lar(s,p),continente,atividade:Ilha.atividade(s,p),
    nascimento,morte,geracao,par,vinculo,desde,pais:[...pais],oficio,amigos,saude:d.mentes[id]?.saude??null}
 });
 const fichas=Aprender.fichas(d,s).map(({id,buscas,frutos,acao,sucesso,estimativas,peso,recentes,neblina,alto})=>
  ({id,buscas,frutos,acao,sucesso,estimativas:estimativas&&[...estimativas],peso,
    recentes:recentes?recentes.split(' '):[],neblina,alto,saude:d.mentes[id].saude}));
 const noticias=s.eventos.map(({mes,tipo,texto,ids,fatos})=>({mes,tipo,texto,ids:[...ids],...(fatos?{fatos:{...fatos}}:{})}));
 const {casamentos,nascimentos,obitos}=s,{mes,dia,ritmo,ultimoRitmo,rev}=d;
 return {pessoas,noticias,casamentos,nascimentos,obitos,vivos:vivos.length,mes,dia,
  inicio:d.inicioAprendizado,seg:Math.floor(d.seg),utc,modo,fichas,anterior:anterior||null,
  rev,ritmo,ultimoRitmo,livre:Math.floor(livre),casas,ecologia,observador:Observador.retrato(d),crises:Crises.retrato(d),
  regioes:Natureza.retrato(d,s).map((r,i)=>({...r,ensino:Heranca.local(d,i)})),horarios:d.regioes.map((r,i)=>Aprender.rotina(d,i))}
};
