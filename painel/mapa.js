/* ØRIGEM · Atlas do Cedro. Terreno sem ocupação impressa.
   As populações, os estágios e os lares vêm do motor. Os deslocamentos
   dentro de cada região são ilustrativos e não mudam o estado do mundo. */
(()=>{
'use strict';
globalThis.MapaIlha=function(canvas,aoSelecionarId,aoHora){
 const {sin,cos,PI,sqrt,asin,atan2,min,max,abs,round,floor,hypot}=Math;
 const T=2*PI,W=1536,H=1024,lim=(v,a=0,b=1)=>max(a,min(b,v)),frac=x=>x-floor(x);
 const locais=[
  [705,530,'Cedro'],[240,496,'Campos do Oeste'],[1125,194,'Montanhas do Norte'],
  [420,844,'Floresta do Sudoeste'],[1300,550,'Dunas do Leste'],
  [1200,847,'Porto do Sudeste'],[380,200,'Vulcão do Noroeste']
 ];
 const tela=()=>document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false});
 const textura=tela(),esfera=tela(),luz=tela(),g=luz.getContext('2d'),e=esfera.getContext('2d');
 const arte=new Image(),dedos=new Map(),eventos=new AbortController(),opt={signal:eventos.signal};
 const cores=['#ee7443','#4b91e7','#fbba36','#cd61ad','#38b395','#e06366','#7988ea','#a969da'];
 let w=1,h=1,dpr=1,x0=W/2,y0=H/2,z=1,r=1,globo=false,pronto=false,falha=false,texels;
 let grupo=[],alvos=[],habitantes=[],regioes=[],lares=[],animais=[],sel=null,seguindo=false,mouse=null,arraste=false,grade=false;
 let dias=0,base=0,taxa=0,utc=null,passos=0,parada=true,visivel=true,fechado=false;
 let quadro=0,ultimo=0,refazer=true,mascara,raios,brilho='',ultimaHora='',ultimoZoom=0;
 const agora=()=>performance.now(),lon=x=>(x-x0)/W*T,lat=y=>(.5-y/H)*PI;
 const atual=t=>dias+taxa*lim(t-base,0,6600);
 function pos(x,y){
  if(!globo)return [w/2+(x-x0)*w*z/W,h/2+(y-y0)*h*z/H,1];
  const a=lat(y),b=lon(x),p=lat(y0),k=cos(a)*cos(b);
  return [w/2+r*cos(a)*sin(b),h/2-r*(sin(a)*cos(p)-k*sin(p)),sin(a)*sin(p)+k*cos(p)]
 }
 function normalizar(){
  if(globo){x0=frac(x0/W)*W;y0=lim(y0,0,H)}
  else{x0=lim(x0,W/2/z,W-W/2/z);y0=lim(y0,H/2/z,H-H/2/z)}
  r=h*.425*z;refazer=true
 }
 function fundo(){
  const f=textura.getContext('2d',{willReadFrequently:true});
  textura.width=W;textura.height=H;f.drawImage(arte,0,0,W,H);
  // Fechar a emenda do globo. A projeção plana usa o terreno inteiro.
  texels=f.getImageData(0,0,W,H).data;
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){
   const a=lim(min(x,W-1-x,y,H-1-y)/25);
   if(a<1)for(let k=0;k<3;k++)texels[i+k]=texels[i+k]*a+(4+31*k)*(1-a)
  }
 }
 // Projeção ortográfica inversa em memória. A malha só muda ao mover a câmera.
 function projetar(){
  const escala=min(dpr,sqrt((arraste?95000:650000)/(w*h))),m=round(w*escala),n=round(h*escala);
  esfera.width=m;esfera.height=n;
  const imagem=e.createImageData(m,n),d=imagem.data,u=sin(lat(y0)),v=cos(lat(y0));
  for(let j=0,i=0;j<n;j++){
   const b=(.5-(j+.5)/n)*h/r;
   for(let k=0;k<m;k++,i+=4){
    const a=((k+.5)/m-.5)*w/r,l=1-a*a-b*b;
    if(l<=0)continue;
    const f=sqrt(l),xx=x0+atan2(a,f*v-b*u)*W/T,yy=(.5-asin(lim(b*v+f*u,-1,1))/PI)*H;
    const q=(min(W-2,(floor(xx)+W)%W)+min(H-2,floor(yy))*W)*4;
    const rim=(1-f)**4,dx=frac(xx),dy=frac(yy);
    for(let k=0;k<3;k++){
     const p=q+k,s=p+4*W;
     const l1=texels[p]*(1-dx)+texels[p+4]*dx,l2=texels[s]*(1-dx)+texels[s+4]*dx;
     d[i+k]=l1*(1-dy)+l2*dy+(k===0?24:k===1?104:147)*rim
    }
    d[i+3]=255
   }
  }
  e.putImageData(imagem,0,0)
 }
 // Vetores normais do planeta em baixa resolução para a faixa de amanhecer.
 function malha(){
  const m=luz.width=246,n=luz.height=164;
  mascara=g.createImageData(m,n);raios=new Float32Array(m*n*3);
  for(let j=0,i=0;j<n;j++)for(let k=0;k<m;k++,i+=3){
   if(globo){
    const a=((k+.5)/m-.5)*w/r,b=(.5-(j+.5)/n)*h/r;
    raios[i]=a;raios[i+1]=b;raios[i+2]=sqrt(max(0,1-a*a-b*b))
   }else{
    const a=((k+.5)/m-.5)*T,b=(.5-(j+.5)/n)*PI;
    raios[i]=sin(a)*cos(b);raios[i+1]=sin(b);raios[i+2]=cos(a)*cos(b)
   }
  }
  brilho=''
 }
 function sombrear(sx,sy){
  const a=globo?lon(sx):(sx/W-.5)*T,b=lat(sy),p=globo?lat(y0):0;
  const X=cos(b)*sin(a),Y=sin(b)*cos(p)-cos(b)*cos(a)*sin(p),Z=cos(b)*cos(a)*cos(p)+sin(b)*sin(p);
  const chave=[X,Y,Z].map(x=>round(x*120)).join('/');
  if(chave===brilho)return;
  brilho=chave;
  const d=mascara.data;
  for(let i=0,j=0;i<d.length;i+=4,j+=3){
   const f=X*raios[j]+Y*raios[j+1]+Z*raios[j+2];
   const noite=lim((.17-f)*2.55),crep=lim(1-abs(f-.01)*4.6)**2;
   d[i]=4+223*crep;d[i+1]=16+77*crep;d[i+2]=48+14*crep;
   d[i+3]=noite*(143+34*lim(-f))*(1-.60*crep)+28*lim(1-2*abs(f))
  }
  g.putImageData(mascara,0,0)
 }
 function disco(x,y,k,cor,b=k){
  c.beginPath();c.ellipse(x,y,k,b,0,0,T);c.fillStyle=cor;c.fill()
 }
 function halo(x,y,k,cor){
  const a=c.createRadialGradient(x,y,0,x,y,k);a.addColorStop(0,cor);a.addColorStop(1,cor.slice(0,7)+'00');
  disco(x,y,k,a)
 }
 function linha(x,y,u,v,cor,l=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=cor;c.lineWidth=l;c.stroke()
 }
 function forma(d,cor,borda,l=.9){
  const p=new Path2D(d);c.fillStyle=cor;c.fill(p);
  if(borda){c.strokeStyle=borda;c.lineWidth=l;c.stroke(p)}
 }
 function astro(x,y,k,lua){
  c.save();c.translate(x,y);c.scale(k/30,k/30);
  halo(0,0,100,lua?'#80b4ffae':'#ff9f29ef');
  if(!lua){
   for(let j=0;j<32;j++){
    c.rotate(T/32);linha(0,27,0,43+13*cos(7*j)+4*sin(passos+j),'#fff6cb66',j%4?.7:1.6)
   }
   halo(0,0,54,'#ffef99')
  }
  const a=c.createRadialGradient(-8,-10,0,0,0,30);
  for(const [i,col] of (lua?['#fff','#c5e6ff','#83a8ce']:['#fffcd3','#ffc643','#ff8b08']).entries())a.addColorStop(i/2,col);
  disco(0,0,30,a);
  if(lua){
   for(const [x,y,r] of [[-10,-11,6],[4,15,4],[-16,9,6],[7,-18,3],[14,-8,7],[-4,21,2],[0,0,4],[22,6,3]]){
    disco(x,y+1,r,'#ffffff8c');disco(x,y,r,'#587db864')
   }
   // A fase acompanha a posição da Lua no atlas.
   const fase=frac(atual(ultimo)/29.53);
   if(fase>.5)c.scale(-1,1);
   c.beginPath();c.arc(0,0,30,-PI/2,PI/2);
   const d=cos(T*fase);
   c.ellipse(0,0,abs(30*d),30,0,PI/2,d<0?3*PI/2:-PI/2,d>=0);
   c.fillStyle='#102946da';c.fill()
  }
  c.beginPath();c.arc(0,0,30,0,T);c.strokeStyle=lua?'#daeaffb0':'#ffffd5';c.lineWidth=lua?1:2;c.stroke();
  c.restore()
 }
 function ceu(sx,mx){
  c.fillStyle='#030c1b';c.fillRect(0,0,w,h);
  halo(w*.31,h*.41,w*.54,'#10375b');halo(w*.75,h*.64,h*.56,'#1a2550');
  for(let i=0;i<210;i++)disco(frac(i*.6801)*w,frac(i*.0041+i*i*.173)*h,(i%5+1)*.19,i%8?'#bbdeff96':'#fff2cc');
  halo(w/2,h/2,r*1.19,'#5acaff9c');
  for(const [x,luna] of [[sx,false],[mx,true]]){
   const a=lon(x);
   astro(w/2+sin(a)*w*.39,h/2-cos(a)*h*.462,h*(luna?.025:.034),luna)
  }
  c.drawImage(esfera,0,0,w,h);
  c.save();c.beginPath();c.arc(w/2,h/2,r,0,T);c.clip();
  c.drawImage(luz,0,0,w,h);c.restore();
  c.beginPath();c.arc(w/2,h/2,r,0,T);c.strokeStyle='#82d4f8bd';c.lineWidth=1.25;c.stroke()
 }
 function plano(sx,mx){
  const [x,y]=pos(0,0);
  c.drawImage(textura,x,y,w*z,h*z);c.drawImage(luz,x,y,w*z,h*z);
  for(const [u,luna] of [[sx,false],[mx,true]]){
   const k=(luna?21:27)*h/H*z;
   for(const dx of [-W,0,W]){
    const [a,b]=pos(u+dx,luna?81:39);
    if(a>-k*3&&a<w+k*3&&b>-k*3)astro(a,b,k,luna)
   }
  }
 }
 function hora(t){
  const minutos=floor(frac(t)*1440+1e-7)%1440;
  return String(floor(minutos/60)).padStart(2,'0')+'h'+String(minutos%60).padStart(2,'0')
 }
 function inversa(a,b){
  const f=sqrt(max(0,1-a*a-b*b)),t=lat(y0);
  return [atan2(a,f*cos(t)-b*sin(t))*W/T,asin(lim(b*cos(t)+f*sin(t),-1,1))*H/PI]
 }
 function paralelo(t){
  c.save();
  for(let i=0;i<=12;i++){
   c.beginPath();c.setLineDash(i===6?[]:[3,4]);c.lineWidth=i===6?1.2:.85;
   c.strokeStyle=i===6?'#ffdf94c7':'#fff4c292';
   for(const horizontal of [true,false]){
    let anterior=false;
    const passos=globo?120:1;
    for(let j=0;j<=passos;j++){
     const [x,y,f]=pos(W*(horizontal?j/passos:i/12),H*(horizontal?i/12:j/passos));
     if(f>0){if(anterior)c.lineTo(x,y);else c.moveTo(x,y)}
     anterior=f>0
    }
   }
   c.stroke()
  }
  c.restore();
  if(!mouse)return;
  let [x,y]=mouse;
  x-=w/2;y-=h/2;
  if(globo&&hypot(x,y)>r)return;
  const [u,v]=globo?inversa(x/r,-y/r):[x*W/w/z,-y*H/h/z];
  const px=frac((x0+u)/W)*W,py=y0-v;
  const coord=(valor,sinais)=>abs(valor).toFixed(1).replace('.',',')+'° '+sinais[+(valor>0)];
  etiqueta(w/2,h-23,coord(lat(py)*180/PI,'SN')+'   '+coord(360*(px/W-.5),'OL')+'  ·  '+hora(t+(px-locais[0][0])/W))
 }
 function etiqueta(x,y,txt){
  c.font='600 12px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
  const k=min(w-12,c.measureText(txt).width+22);
  x=lim(x,k/2+5,w-k/2-5);y=lim(y,18,h-18);
  c.beginPath();c.roundRect(x-k/2,y-13,k,26,12);c.fillStyle='#082d36f2';c.fill();
  c.strokeStyle='#fada94';c.lineWidth=1;c.stroke();
  c.fillStyle='#fff5d7';c.fillText(txt,x,y+.3,k-12)
 }
 // A mesma latitude, declinação e hora usada em Aprender.rotina.
 function rotina(t,i,sy){
  const [x,y]=locais[i],local=t+(x-locais[0][0])/W,hora=24*frac(local);
  const janela=12/PI*Math.acos(-Math.tan(lat(y))*Math.tan(lat(sy)));
  const noite=hora<12-janela||hora>=12+janela;
  return {local,noite,manha:hora<12}
 }
 function moradia(x,y,k,n,sol,j){
  const escuro=sol<0,oficina=n===4&&j===0;
  const viga='#52362c',luz=escuro?'#ffca6b':'#41272a';
  c.save();c.translate(x,y);c.scale(k,k);c.lineJoin='round';
  disco(2,0,18,'#0b191ca6',5);
  if(escuro)halo(0,-4,32,'#ee842c80');
  if(n===1){
   // Abrigo de galhos e folhas, aberto na frente.
   forma('M-17 0L-6 -20L6 -20L18 -3L5 1Z',escuro?'#96713a':'#d4ad55',viga);
   forma('M-17 0L-6 -20L5 1Z',escuro?'#615736':'#85713f',viga);
   forma('M-12 0L-6 -13L0 1Z',luz);
   for(let i=0;i<3;i++)linha(-3+4*i,-18,7+4*i,-2,'#5c431d82');
   linha(-18,1,-4,-23,'#ffe19c',1.4);linha(6,1,-8,-23,viga,1.8)
  }else if(n===2){
   // Cabana redonda de barro com palha.
   forma('M-13 -11H13V-1Q0 5 -13 -1Z',escuro?'#965d41':'#ebad72',viga);
   forma('M-17 -10Q-9 -14 0 -26Q9 -14 17 -10Q0 -5 -17 -10Z',escuro?'#8d6b42':'#e9b756',viga);
   for(let i=-2;i<=2;i++)linha(i*2,-19,i*6,-10,'#754723a6');
   forma('M-4 1V-3A4 4 0 0 1 4 -3V1Z',luz)
  }else{
   // Casa com paredes de madeira. Na oficina, um anexo de trabalho.
   forma('M-15 -13L-6 -24L15 -20V-2L3 2L-15 -1Z',escuro?'#ad785b':'#f2cc95',viga);
   forma('M3 2V-11L15 -15V-2Z',escuro?'#634938':'#ba7953',viga);
   if(oficina){
    c.fillStyle='#bfa489';c.fillRect(6,-30,5,13);
    linha(8,-31,8,-28,viga,7);
    for(let j=0;j<3;j++){
     const a=frac(passos*.36+j/3);disco(8+a*10,-32-a*17,2+3*a,'#ebedf567')
    }
    linha(17,-10,17,-1,viga,2);linha(27,-10,27,-3,viga,2);
    forma('M14 -14L28 -11L31 -6L15 -8Z','#ddb86f',viga)
   }
   forma('M-18 -11L-6 -26L8 -28L18 -14L3 -10L-6 -22L-15 -11Z',escuro?'#824536':'#ae5035',viga);
   linha(-6,-26,8,-28,'#efbe8b',1.7);
   c.fillStyle=luz;c.fillRect(-9,-9,6,9);c.fillRect(7,-8,4,4)
  }
  c.restore()
 }
 function povoado(i,sol){
  const n=regioes[i]?.nivel;
  if(!habitantes[i]||!(n>=1&&n<=4))return;
  const [u,v]=locais[i],q=min(8,lares[i]);
  // Uma amostra de lares com ocupação confirmada, em torno do centro.
  for(let j=q-1;j>=0;j--){
   const a=T*j/7+PI/2;
   const [x,y,f]=pos(u+(j?cos(a)*44:0),v+(j?sin(a)*28:0));
   if(f<=.05||x< -80||x>w+80||y< -80||y>h+100)continue;
   const k=lim(w*z/1620,.29,2.6)*lim(f*2,.22,1)*(globo?.73:1);
   moradia(x,y,k,n,sol,j)
  }
 }
 function pessoa(q,destaque){
  const {x,y,k,p}=q,dir=cos(q.fase)>0?1:-1;
  c.save();c.translate(x,y);c.scale(k*dir,k);
  const cor=cores[p.id%cores.length],pele=['#f7be89','#bc744b','#efae7d','#99542e'][p.id%4];
  const cabelo=p.idade>63?'#e6e0c9':['#542819','#30232a','#753f21'][p.id%3];
  disco(0,0,12,'#051226aa',5);
  if(destaque){disco(0,0,15,'#ffdb7c',6);disco(0,0,11,'#104044',4)}
  c.lineCap=c.lineJoin='round';
  if(q.noite){
   // Em repouso, sem o ciclo de caminhada.
   disco(-8,-5,8,cabelo);disco(-7,-5,6,pele);linha(-7,-5,-4,-5,'#45292a',1.5);
   disco(6,-4,11,cor,6);linha(-1,-9,-1,0,'#fff1b9',2);
   c.restore();return
  }
  const andar=p.idade<2?0:sin(passos*5+p.id)*3;
  for(const i of [-1,1]){
   linha(i*3,-9,i*3+i*andar,-1,'#19243d',4);
   linha(i*6,-17,i*9-andar,-10,pele,3.5)
  }
  c.translate(0,-abs(andar)*.48);
  linha(0,-17,0,-10,'#132742',15);linha(0,-17,0,-10,cor,12);linha(-5,-11,5,-11,'#fff1b9',2);
  if(p.sexo==='F')disco(-8,-27,5,cabelo);
  disco(0,-27,10,'#341f23');disco(.7,-27,8.4,pele);disco(-1,-31,9,cabelo,5.7);disco(-6,-26,3,cabelo,5);disco(5,-26,1.6,'#362823');
  if(p.id%3===0){disco(0,-35,8,'#d38332',6);disco(0,-33,13,'#ffe5a5',3)}
  if(q.manha&&p.idade>=4){
   forma('M-16 -14L-6 -14L-8 -7L-14 -7Z','#c58646','#513c26');
   disco(-12,-15,2,'#da5532');disco(-9,-15,1.8,'#a4ca46')
  }else if(!q.manha&&p.idade>=18){
   linha(9,-17,14,-2,'#643d2c',2);linha(12,-2,17,-2,'#e6c28d',3)
  }
  c.restore()
 }
 // Clareiras, cursos de água e canais de cada região na textura do atlas.
 // São amostras visuais. A quantidade na legenda vem do censo regional.
 const habitats=[
  [['doméstico',622,594],['terra',574,438],['ave',707,416],['rio',776,394],['inseto',819,574]],
  [['terra',144,413],['réptil',283,579],['ave',265,386],['rio',200,532]],
  [['cetáceo',964,355],['terra',1025,158],['ave',1304,183],['mar',969,467]],
  [['terra',234,854],['ave',487,764],['réptil',475,900],['rio',348,921]],
  [['terra',1214,439],['réptil',1380,627],['ave',1392,471],['rio',1282,595]],
  [['cetáceo',727,847],['mar',995,883],['ave',1096,803],['mar',701,965]],
  [['terra',208,178],['réptil',440,256],['ave',443,117],['mar',605,176]]
 ];
 const cobra=nom=>/cobra|jiboia|sucuri|cascavel|víbora/.test(nom);
 function amostrar(){
  animais=[];
  habitats.forEach((pontos,i)=>{
   const fauna=(regioes[i]?.fauna||[]).filter(a=>a.quantidade>0&&(a.tipo!=='doméstico'||habitantes[i]));
   const usados=new Set();
   for(const [tipo,u,v] of pontos){
    const modelos={
     doméstico:/^galinha$/,terra:/capivara|coelho|raposa|cervo|lobo|veado|rena|alce|lebre|onça|gazela|dromedário|cabra-montês/,
     cetáceo:/baleia|orca/,rio:/lambari|tilápia|carpa|pacu|piranha|tambaqui|peixe-do-deserto/,
     mar:/atum|sardinha|barracuda|bacalhau|arraia|polvo|tartaruga|golfinho|tubarão/,
     ave:/águia|coruja|gaivota|arara|gavião|falcão|andorinha|tucano|papagaio|bem-te-vi|corvo/,
     inseto:/abelha|borboleta/
    };
    const grupo=fauna.filter(a=>!usados.has(a)&&(tipo==='réptil'?cobra(a.nome):
     a.tipo===(tipo==='cetáceo'?'mar':tipo)&&modelos[tipo].test(a.nome)));
    if(!grupo.length)continue;
    const preferido=grupo.find(a=>tipo==='doméstico'?a.nome==='galinha':tipo==='mar'?/atum|sardinha|barracuda|bacalhau/.test(a.nome):tipo==='cetáceo'?a.nome.startsWith('baleia'):false);
    const animal=preferido||grupo[(floor(dias/2)+i)%grupo.length];
    usados.add(animal);
    animais.push({i,u,v,animal})
   }
  })
 }
 function nadar(nome,s,b){
  if(/baleia|orca|golfinho|tubarão/.test(nome)){
   const cor=nome==='orca'?'#101b28':'#355478';
   for(let j=0;j<2;j++){
    const a=frac(s*.44+j/2);
    c.beginPath();c.ellipse(-4,4,19+12*a,2+a*2,0,0,T);
    c.strokeStyle='rgba(168,245,255,'+(1-a)+')';c.lineWidth=.9;c.stroke()
   }
   c.translate(0,b*1.8);
   forma('M-18 -1Q-14 -4 -11 -10Q-6 -10 -5 -7C12 -14 25 -6 20 1Q12 12 -8 4Z',cor,'#b5eeff');
   forma('M-14 0Q-27 -11 -29 -5L-24 0L-28 6Q-23 8 -14 0',cor,'#b5eeff');
   forma('M-6 3Q6 6 21 -2Q15 10 -6 3','#dde9df');
   forma('M6 2Q1 11 -7 10L0 1',cor);
   disco(13,-3,1.25,'#031524');
   if(nome.startsWith('baleia')){
    const a=frac(s*.41);
    if(a<.5)for(let j=0;j<11;j++)disco(9+sin(j*43)*15*a,-8-4*a*(1-2*a)*(23+11*cos(j*32)),1.1-a,'#e4fbffed')
   }
  }else if(/polvo|caranguejo|ouriço/.test(nome)){
   for(let j=-3;j<=3;j++)linha(0,0,j*4,6+4*cos(s*4+j),'#ff9961',2);
   disco(0,-3,6,'#bf543c');disco(3,-5,1.5,'white')
  }else if(/tartaruga|arraia/.test(nome)){
   for(const j of [-1,1])linha(0,0,2+4*b,j*10,'#b2d7a6',5);
   disco(9,0,3,'#a1c28f');disco(-1,0,8,'#315958',6);disco(0,-1,5,'#698975',4)
  }else{
   const cor=/atum|bacalhau|barracuda/.test(nome)?'#aee2ed':'#efc460';
   forma('M-6 0Q0 -8 10 0Q0 8 -6 0L-12 4L-12 -4Z',cor,'#143f59');
   disco(5,-.6,1,'#163b53');linha(-17,0,-14,0,'#f6ffffbb')
  }
 }
 function bicho({nome,tipo,quantidade},s,b,noite){
  const mar=tipo==='mar'||tipo==='rio';
  if(mar){
   const quantidadeVisivel=/atum|bacalhau|sardinha|lambari|tilápia|carpa|piranha/.test(nome)?min(3,quantidade):1;
   for(let i=0;i<quantidadeVisivel;i++){
    c.save();if(i)c.translate(-i*9,i===1?-8:8);
    nadar(nome,s,b);c.restore()
   }
  }else if(cobra(nome)){
   const escamas=/coral/.test(nome)?'#f27a44':'#8ba455';
   c.beginPath();
   for(let j=0;j<29;j++)c.lineTo(13-j,4*sin(j*.34+s*4));
   c.strokeStyle='#182a23';c.lineWidth=5.5;c.stroke();c.strokeStyle=escamas;c.lineWidth=3.5;c.stroke();
   const y=4*sin(s*4);disco(13,y,4,escamas,3);disco(14,y-1,1,'#181f13');
   linha(17,y,20,y-b,'#d33',1)
  }else if(nome==='galinha'){
   disco(0,0,10,'#0b1f22aa',2);
   for(let i of [-1,1])linha(i*3,-5,i*(3+b*2),0,'#f4ac3d',2);
   forma('M-5 -6Q-14 -6 -11 -16L-2 -12Z','#783723');
   disco(0,-9,8,'#fff9dd',6);disco(-2,-8,5,'#e9be77',3);
   c.translate(6,-14+4*max(0,b));
   disco(0,-4,3,'#e63716');disco(0,0,4,'#fff8e2');disco(1,-1,1,'#29253b');
   forma('M4 -1L8 1L4 2Z','#ee932a')
  }else if(tipo==='ave'||nome==='morcego'||tipo==='inseto'){
   const cor=/arara/.test(nome)?'#d94839':/gaivota/.test(nome)?'#fdfbf4':'#293142';
   if(tipo==='inseto')c.scale(.55,.55);
   for(let i of [-1,1]){
    c.save();c.scale(i,1);c.rotate(-.48-.53*b);
    forma('M0 0Q10 -9 19 -2Q10 -4 1 4Z',cor,'#fff3ce',1.15);
    c.restore()
   }
   disco(0,1,3,tipo==='inseto'?'#ffc530':cor,5);disco(1,-4,1.8,'#fbd36e')
  }else{
   const rena=/veado|cervo|rena|alce|gazela|cabra/.test(nome),lebre=/coelho|lebre/.test(nome);
   const cor=/raposa|onça|feneco|dromedário/.test(nome)?'#dc8c37':/lobo|javali|anta/.test(nome)?'#51403e':lebre?'#f4dec4':'#ad6940';
   disco(0,0,11,'#0b1f22aa',2);
   if(lebre)c.translate(0,-5*max(0,b));
   for(const i of [-1,1])for(const j of [-1,1])linha(i*6,-7,i*6+j*(2+2*b),0,j<0?'#42302b':cor,2.6);
   if(/raposa|lobo|cão|gato/.test(nome))linha(-7,-8,-17,-12+b*3,cor,5);
   const camelo=nome==='dromedário';
   if(camelo){
    disco(-2,-12,5,cor);linha(7,-7,13,-19,cor,6)
   }
   disco(0,-9,10,cor,5.5);
   if(nome.includes('onça'))for(let i=0;i<6;i++)disco(i*2.5-6,-9+2*sin(i*3.5),1,'#392724');
   c.translate(camelo?14:8,(camelo?-20:-14)+(noite?3:0));
   if(rena)for(const i of [-1,1]){
    linha(0,0,i*5,-9,'#f5d5a2',1.7);linha(i*3,-5,i*2,-9,'#f5d5a2',1.3)
   }
   if(lebre)for(const i of [-1,1])linha(0,0,3*i,-11,cor,3.5);
   disco(1,0,5,cor,4);disco(3,-1,1.1,'#10212d');disco(6,1,1.4,'#372c29')
  }
 }
 function fauna(t,sy){
  for(const {i,u,v,animal} of animais){
   const {tipo,nome}=animal,{noite}=rotina(t,i,sy);
   const ave=tipo==='ave'||tipo==='inseto'||nome==='morcego';
   if(ave&&noite!==/coruja|morcego/.test(nome))continue;
   const mar=tipo==='mar',rio=tipo==='rio';
   const s=passos+v*.13,b=sin(s*(ave?5.5:mar?1.5:3.6)),a=s*(ave?.52:mar?.17:.31);
   const [x,y,f]=pos(u+(ave?37:mar?16:rio?3:9)*sin(a),v+(ave?9:mar?5:2)*cos(a));
   if(f<.1||x< -64||x>w+64||y< -64||y>h+64)continue;
   const k=lim(w/1100,.41,1.15)*lim(sqrt(z),1,2.5)*lim(f*2,.42,1)*(mar||rio?.83:1);
   c.save();c.translate(x,y);c.scale(cos(a)<0?-k:k,k);c.lineJoin=c.lineCap='round';
   c.globalAlpha=noite?.74:.96;
   bicho(animal,s,b,noite);
   c.restore();
   alvos.push({x,y,k,i,animal})
  }
 }
 function alvo(x,y){
  let hit,d=Infinity;
  for(const a of alvos){
   const v=hypot(x-a.x,y-a.y+(a.p?(a.noite?4:19)*a.k:0));
   if(v<(a.p||a.animal?max(11,18*a.k):18)&&v<d){hit=a;d=v}
  }
  return hit
 }
 function aldeias(t,sx,sy){
  alvos=[];
  const pontos=[];
  fauna(t,sy);
  locais.forEach(([u,v,nome],i)=>{
   const [x,y,f]=pos(u,v);
   if(f<=.035)return;
   const sol=sin(lat(v))*sin(lat(sy))+cos(lat(v))*cos(lat(sy))*cos(T*(u-sx)/W);
   povoado(i,sol);
   pontos.push({x,y,i,nome,t:t+(u-locais[0][0])/W})
  });
  for(const a of grupo){
   const {p,u,v,i}=a,{noite,manha}=rotina(t,i,sy);
   const fase=passos*.53+p.id*2.31,k=noite||p.idade<2?0:manha?7:3;
   const [x,y,f]=pos(u+k*sin(fase),v+k*.62*cos(fase));
   if(f<.055||x<0||x>w||y<0||y>h+30)continue;
   alvos.push({x,y,p,fase,manha,noite,k:lim(w/1270,.42,.78)*lim(sqrt(z),1,2.4)*(p.idade<4?.68:p.idade<13?.83:1)*lim(f*3,.61,1)})
  }
  alvos.sort((a,b)=>a.y-b.y);alvos.push(...pontos);
  const hover=mouse&&alvo(...mouse),foco=hover||alvos.find(a=>a.p?.id===sel);
  const cursor=arraste?'grabbing':hover?'pointer':grade?'crosshair':'grab';
  if(canvas.style.cursor!==cursor)canvas.style.cursor=cursor;
  for(const q of alvos)if(q.p&&q!==foco)pessoa(q,false);
  if(foco){
   const {x,y,p,i,nome,t,k,animal}=foco;
   if(p){
    pessoa(foco,true);
    etiqueta(x,y-(foco.noite?15:43)*k-19,p.nome+' · '+(foco.noite?'Dormindo':foco.manha?'Manhã':'Tarde'))
   }else if(animal)etiqueta(x,y-19*k-16,animal.nome+' · '+animal.quantidade+' na região');
   else etiqueta(x,y-29,nome+' · '+(habitantes[i]||0)+' hab. · '+hora(t))
  }
 }
 function desenhar(ms){
  if(fechado||!w||!h)return;
  c.setTransform(dpr,0,0,dpr,0,0);
  if(!pronto){
   c.fillStyle='#071e35';c.fillRect(0,0,w,h);
   etiqueta(w/2,h/2,falha?'Mapa indisponível. Atualize a página.':'Abrindo o atlas…');return
  }
  if(refazer){if(globo)projetar();malha();refazer=false}
  const t=atual(ms),sx=frac(locais[0][0]/W+.5-t)*W,sy=(.5-.13*sin(T*(floor(t)-80)/365))*H;
  const mx=frac(sx/W+.5+t/29.53)*W;
  const txt=hora(t)+' · '+(rotina(t,0,sy).noite?'Noite':'Dia');
  if(aoHora&&utc!=null&&txt!==ultimaHora){aoHora(txt);ultimaHora=txt}
  sombrear(sx,sy);
  if(globo)ceu(sx,mx);else plano(sx,mx);
  if(grade)paralelo(t);
  aldeias(t,sx,sy)
 }
 function animar(ms){
  quadro=0;
  if(fechado||document.hidden||!visivel)return;
  if(!parada&&ultimo&&ms-ultimo<65&&!refazer){pedir();return}
  if(!parada&&ultimo)passos+=min(100,ms-ultimo)/1000;
  ultimo=ms;desenhar(ms);
  if(!parada&&pronto)pedir()
 }
 function pedir(){if(!quadro&&!fechado&&visivel&&!document.hidden)quadro=requestAnimationFrame(animar)}
 function ajustar(){
  if(fechado)return;
  w=max(1,canvas.clientWidth);h=max(1,canvas.clientHeight);
  dpr=min(2,devicePixelRatio||1,2048/w);
  canvas.width=round(w*dpr);canvas.height=round(h*dpr);
  normalizar();pedir()
 }
 function mover(x,y,n){
  x0=x;y0=y;z=n;mouse=null;normalizar();pedir()
 }
 function centro(){seguindo=false;mover(globo?locais[0][0]:W/2,H/2,1)}
 function foco(a){seguindo=true;mover(a.u,a.v,globo?2.35:3.55)}
 function ampliar(k,x=w/2,y=h/2){
  if(!Number.isFinite(k)||k<=0)return;
  const n=lim(z*k,1,globo?6:7);
  if(globo){
   const a=(x-w/2)/r,b=(h/2-y)/r;
   if(a*a+b*b<1){
    const p=inversa(a,b),q=inversa(a*z/n,b*z/n);
    x0+=p[0]-q[0];y0-=p[1]-q[1]
   }
  }else{x0+=(x/w-.5)*W*(1/z-1/n);y0+=(y/h-.5)*H*(1/z-1/n)}
  z=n;mouse=null;normalizar();pedir()
 }
 function deslocar(dx,dy){
  seguindo=false;mouse=null;
  x0-=globo?dx/r*W/T:dx*W/w/z;y0-=globo?dy/r*H/PI:dy*H/h/z;
  normalizar();pedir()
 }
 const ponto=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
 function distancia(){const [a,b]=dedos.values();return max(1,hypot(a[0]-b[0],a[1]-b[1]))}
 canvas.addEventListener('pointerdown',ev=>{
  if(ev.button!==0)return;
  canvas.setPointerCapture(ev.pointerId);dedos.set(ev.pointerId,ponto(ev));mouse=null;
  if(dedos.size>=2){arraste=true;ultimoZoom=distancia()}
 },opt);
 canvas.addEventListener('pointermove',ev=>{
  const p=ponto(ev),q=dedos.get(ev.pointerId);
  if(!q){if(!dedos.size&&ev.pointerType!=='touch'){mouse=p;pedir()}return}
  const dx=p[0]-q[0],dy=p[1]-q[1];
  if(!arraste&&hypot(dx,dy)<4)return;
  arraste=true;dedos.set(ev.pointerId,p);
  if(dedos.size===1)deslocar(dx,dy);
  else{const d=distancia();ampliar(d/ultimoZoom);ultimoZoom=d}
 },opt);
 function soltar(ev){
  if(!dedos.delete(ev.pointerId)||dedos.size)return;
  if(ev.type==='pointerup'&&!arraste){
   const a=alvo(...ponto(ev));
   if(a?.p)aoSelecionarId?.(a.p.id);
   else if(a?.animal){mouse=ponto(ev);pedir()}
   else if(a){seguindo=false;mover(...locais[a.i].slice(0,2),globo?2:3)}
  }
  if(arraste){arraste=false;refazer=true}pedir()
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,soltar,opt);
 canvas.addEventListener('pointerleave',()=>{mouse=null;pedir()},opt);
 canvas.addEventListener('wheel',ev=>{
  ev.preventDefault();ampliar(Math.exp(lim(-ev.deltaY*(ev.deltaMode?.04:.0016),-.4,.4)),...ponto(ev))
 },{...opt,passive:false});
 canvas.addEventListener('keydown',ev=>{
  const d={ArrowLeft:[42,0],ArrowRight:[-42,0],ArrowUp:[0,42],ArrowDown:[0,-42]}[ev.key];
  if(d)deslocar(...d);
  else if(ev.key==='Home')centro();
  else if(['+','=','-'].includes(ev.key))ampliar(ev.key==='-'?1/1.3:1.3);
  else return;ev.preventDefault()
 },opt);
 canvas.style.touchAction='none';canvas.tabIndex=0;
 document.addEventListener('visibilitychange',pedir,opt);
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(ajustar):null;
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(v=>{visivel=v[0].isIntersecting;pedir()}):null;
 ajustar();ro?.observe(canvas);io?.observe(canvas);
 arte.onload=()=>{if(!fechado){fundo();pronto=true;refazer=true;pedir()}};
 arte.onerror=()=>{falha=true;pedir()};arte.src='/atlas.webp';
 return {
  atualizar(lista,selecionado,pausa,dados){
   if(fechado)return;
   const anterior=grupo.find(q=>q.p.id===sel),ag=agora(),t=atual(ag);
   if(dados&&dados.utc!==utc){
    dias=((dados.mes||0)*7200+(dados.seg||0))*365/86400;
    utc=dados.utc
   }else dias=t;
   base=ag;parada=!!pausa||dados?.ritmo===0;
   taxa=parada?0:(dados?.ritmo||10)*365/86400000;
   if(parada)ultimo=0;
   habitantes=locais.map(()=>0);
   for(const p of dados?.pessoas||lista)if(p.morte==null)habitantes[p.continente||0]++;
   regioes=dados?.regioes||[];
   lares=locais.map(()=>0);
   for(const casa of dados?.casas||[])if(casa.lotacao>0)lares[casa.continente||0]++;
   amostrar();
   const total=locais.map(()=>0);
   grupo=lista.filter(p=>p.morte==null).map(p=>{
    const i=locais[p.continente]?p.continente:0,[x,y]=locais[i],j=total[i]++;
    const anel=j<8?1:j<20?2:3,passo=j-[0,0,8,20][anel],a=T*(passo+.5)/(4+4*anel);
    const k=i===0?1:.94;
    let u=x+k*(40+43*anel)*cos(a);
    let v=y+k*(28+27*anel)*sin(a);
    if(v<y)v-=14;
    // A margem norte do oásis e a enseada do sudeste cortam o anel.
    if(i===4&&v>565&&u>1235&&u<1345)v=565;
    if(i===5&&u<1110&&v>842)u=1110;
    return {p,i,u,v}
   });
   const a=grupo.find(q=>q.p.id===selecionado);
   if(a&&(sel!==selecionado||!anterior||seguindo&&(anterior.u!==a.u||anterior.v!==a.v)))foco(a);
   sel=selecionado;
   if(!a)seguindo=false;
   pedir()
  },
  modo(nome){
   if(!['globo','plano'].includes(nome)||(nome==='globo')===globo)return;
   globo=nome==='globo';const a=grupo.find(q=>q.p.id===sel);
   if(a&&seguindo)foco(a);else centro()
  },
  zoom:ampliar,centro,grade(ativa){grade=!!ativa;pedir()},
  destruir(){
   fechado=true;cancelAnimationFrame(quadro);eventos.abort();dedos.clear();ro?.disconnect();io?.disconnect();
   for(const cv of [textura,esfera,luz])cv.width=0;
   grupo=[];alvos=[];regioes=[];animais=[];texels=raios=mascara=null
  }
 };
}
})();
