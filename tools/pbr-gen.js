#!/usr/bin/env node
'use strict';
/* PBR-GEN (v1 r19) — gerador de mapas PBR a partir de um height map (mapa de altura).
   Sem dependências (só Node: lê e grava PNG com o zlib embutido).

   Gera, a partir da altura: normal, AO (oclusão), curvatura, cavity (frestas) e roughness (aspereza),
   e o pacote do jogo (1 PNG RGBA por superfície): R,G = normal (x,y; o z sai no shader), B = AO×cavity, A = aspereza
   (0,5 = a aspereza do material; acima = mais áspero, abaixo = mais liso).

   Uso:
     node tools/pbr-gen.js                         → refaz as texturas do jogo (tex/pbr/*.png) a partir dos height maps procedurais
     node tools/pbr-gen.js --maps /tmp/pbr         → idem + grava os 6 mapas de cada superfície e uma prévia (previa.html)
     node tools/pbr-gen.js --in altura.png --out /tmp/x [--size 2] [--depth .006] [--rough .85] [--name foam]
                                                   → um height map qualquer (PNG cinza/RGB, 8 ou 16 bits): mapas + pacote + prévia
   Opções: --size = largura do quadro em metros (padrão 2), --depth = relevo do branco ao preto em metros (padrão .006),
           --rough = aspereza média do pacote (só para o mapa roughness.png de visualização), --only asfalto,tijolo (presets).
   As texturas repetem sem emenda (tudo calculado com borda dando a volta). */
const fs=require('fs'),path=require('path'),zlib=require('zlib');

/* ---------- PNG ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xffffffff;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(type,data){const l=Buffer.alloc(4);l.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type,'ascii'),data]);const c=Buffer.alloc(4);c.writeUInt32BE(crc32(td));return Buffer.concat([l,td,c])}
/* ch = 1 (cinza), 3 (RGB) ou 4 (RGBA); px = Uint8Array w*h*ch */
function pngWrite(file,w,h,ch,px){const ct={1:0,3:2,4:6}[ch],stride=w*ch,raw=Buffer.alloc((stride+1)*h);
 for(let y=0;y<h;y++){raw[y*(stride+1)]=0;Buffer.from(px.buffer,px.byteOffset+y*stride,stride).copy(raw,y*(stride+1)+1)}
 const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=ct;ih[10]=0;ih[11]=0;ih[12]=0;
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]))}
/* lê PNG (cinza, cinza+alfa, RGB, RGBA, paleta; 8 ou 16 bits; sem entrelaçamento) → altura Float32 0..1 */
function pngReadHeight(file){const b=fs.readFileSync(file);if(b.readUInt32BE(0)!==0x89504e47)throw new Error('não é PNG: '+file);
 let o=8,w=0,h=0,bd=8,ct=0,il=0,pal=null;const idat=[];
 while(o<b.length){const len=b.readUInt32BE(o),type=b.toString('ascii',o+4,o+8),d=b.subarray(o+8,o+8+len);o+=12+len;
  if(type==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);bd=d[8];ct=d[9];il=d[12]}else if(type==='PLTE')pal=d;else if(type==='IDAT')idat.push(d);else if(type==='IEND')break}
 if(il)throw new Error('PNG entrelaçado não suportado (salve sem interlace)');
 const nch={0:1,2:3,3:1,4:2,6:4}[ct];if(!nch||(bd!==8&&bd!==16&&!(ct===3&&bd===8)))throw new Error('PNG com formato não suportado (use 8 ou 16 bits)');
 const bpp=nch*bd/8,stride=w*bpp,raw=zlib.inflateSync(Buffer.concat(idat)),cur=Buffer.alloc(stride),prev=Buffer.alloc(stride),out=new Float32Array(w*h);
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)],s=raw.subarray(y*(stride+1)+1,(y+1)*(stride+1));
  for(let i=0;i<stride;i++){const a=i>=bpp?cur[i-bpp]:0,up=prev[i],c=i>=bpp?prev[i-bpp]:0;let v=s[i];
   if(f===1)v+=a;else if(f===2)v+=up;else if(f===3)v+=(a+up)>>1;else if(f===4){const p=a+up-c,pa=Math.abs(p-a),pb=Math.abs(p-up),pc=Math.abs(p-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?up:c}
   cur[i]=v&255}
  for(let x=0;x<w;x++){const rd=k=>bd===16?cur.readUInt16BE((x*nch+k)*2)/65535:cur[x*nch+k]/255;let v;
   if(ct===3){const q=cur[x]*3;v=(pal[q]*.3+pal[q+1]*.59+pal[q+2]*.11)/255}else if(nch>=3)v=rd(0)*.3+rd(1)*.59+rd(2)*.11;else v=rd(0);out[y*w+x]=v}
  cur.copy(prev)}
 return {w,h,hgt:out}}

/* ---------- campo de altura (tudo dá a volta na borda = textura sem emenda) ---------- */
const wrap=(i,n)=>((i%n)+n)%n;
function boxBlur(src,w,h,r){if(r<1)return Float32Array.from(src);const tmp=new Float32Array(w*h),out=new Float32Array(w*h),n=2*r+1;
 for(let y=0;y<h;y++){let s=0;for(let k=-r;k<=r;k++)s+=src[y*w+wrap(k,w)];for(let x=0;x<w;x++){tmp[y*w+x]=s/n;s+=src[y*w+wrap(x+r+1,w)]-src[y*w+wrap(x-r,w)]}}
 for(let x=0;x<w;x++){let s=0;for(let k=-r;k<=r;k++)s+=tmp[wrap(k,h)*w+x];for(let y=0;y<h;y++){out[y*w+x]=s/n;s+=tmp[wrap(y+r+1,h)*w+x]-tmp[wrap(y-r,h)*w+x]}}
 return out}
const blur=(a,w,h,r)=>boxBlur(boxBlur(a,w,h,Math.max(1,r>>1)),w,h,Math.max(1,r-(r>>1))); /* 2 caixas ≈ gaussiana */
function normalize01(a){let lo=1e9,hi=-1e9;for(const v of a){if(v<lo)lo=v;if(v>hi)hi=v}const k=hi>lo?1/(hi-lo):0;for(let i=0;i<a.length;i++)a[i]=(a[i]-lo)*k;return a}
/* escala robusta: o percentil p dos |valores| vira 1 */
function robustScale(a,p){const s=Float32Array.from(a,Math.abs).sort();return s[Math.min(s.length-1,Math.floor(s.length*p))]||1}

/* mpx/mpy = metros por pixel em x e em y; depth = metros do preto ao branco */
function computeMaps(H,w,h,o){const mpx=o.sizeX/w,mpy=o.sizeY/h,D=o.depth,N=new Float32Array(w*h*3);
 const at=(x,y)=>H[wrap(y,h)*w+wrap(x,w)];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const gx=((at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1))-(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)))/(8*mpx)*D,
        gy=((at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1))-(at(x-1,y-1)+2*at(x,y-1)+at(x+1,y-1)))/(8*mpy)*D; /* gy = dh/d(linha da imagem, para baixo) */
  /* convenção OpenGL (verde = para cima na imagem): n = (−dh/dx, +dh/dlinha, 1) */
  let nx=-gx,ny=gy,nz=1;const l=Math.hypot(nx,ny,nz);N[(y*w+x)*3]=nx/l;N[(y*w+x)*3+1]=ny/l;N[(y*w+x)*3+2]=nz/l}
 /* AO por horizonte: 8 direções, passos crescentes até ~R px; quanto o horizonte sobe acima do ponto */
 const AO=new Float32Array(w*h),R=o.aoRadius||Math.max(4,Math.round(w/24)),steps=[];for(let d=1;d<=R;d=Math.ceil(d*1.45))steps.push(d);
 const dirs=[];for(let k=0;k<8;k++){const a=k*Math.PI/4+.39;dirs.push([Math.cos(a),Math.sin(a)])}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const h0=H[y*w+x]*D;let occ=0;
  for(const [dx,dy] of dirs){let mt=0;for(const s of steps){const hx=at(Math.round(x+dx*s),Math.round(y+dy*s))*D-h0,dist=s*Math.hypot(dx*mpx,dy*mpy),t=hx/dist;if(t>mt)mt=t}occ+=mt/Math.sqrt(1+mt*mt)}
  AO[y*w+x]=occ/8}
 {const k=(o.aoStrength||1)/Math.max(robustScale(AO,.995),1e-6)*.75;for(let i=0;i<AO.length;i++)AO[i]=Math.max(0,1-AO[i]*k)}
 /* curvatura: altura menos a média em 3 raios (convexo = claro, côncavo = escuro) */
 const C=new Float32Array(w*h);for(const [r,wt] of [[1,.5],[3,.3],[7,.2]]){const B=blur(H,w,h,r);for(let i=0;i<C.length;i++)C[i]+=wt*(H[i]-B[i])}
 {const k=.5/robustScale(C,.99);for(let i=0;i<C.length;i++)C[i]=Math.min(1,Math.max(0,.5+C[i]*k))}
 /* cavity: só as frestas estreitas (abaixo da média de raio 2) */
 const CV=new Float32Array(w*h);{const B=blur(H,w,h,2);for(let i=0;i<CV.length;i++)CV[i]=Math.max(0,B[i]-H[i]);const k=1/robustScale(CV,.995);for(let i=0;i<CV.length;i++)CV[i]=Math.max(0,1-CV[i]*k*.85)}
 /* aspereza: fresta (poeira) = mais áspero; quina convexa gasta = mais liso; + grão fino */
 const RG=new Float32Array(w*h),base=o.rough??.85,rr=o.roughRange??.22;
 for(let i=0;i<RG.length;i++){const x=i%w,y=(i/w)|0;const g=hash(x,y,977)-.5;RG[i]=Math.min(1,Math.max(.04,base+rr*((1-CV[i])*.9-(C[i]-.5)*1.1+g*.25)))}
 return {N,AO,C,CV,RG,base}}

/* ---------- ruído para os presets (todo periódico no tamanho do quadro) ---------- */
function hash(x,y,s){let h=(x*374761393+y*668265263+s*982451653)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
function vnoise(x,y,px,py,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 const g=(a,b)=>hash(wrap(a,px),wrap(b,py),s);return (g(ix,iy)*(1-ux)+g(ix+1,iy)*ux)*(1-uy)+(g(ix,iy+1)*(1-ux)+g(ix+1,iy+1)*ux)*uy}
/* fbm periódico: f = células na largura do quadro (inteiro) */
function fbm(u,v,f,oct,s,ax=1){let a=0,amp=1,t=0;for(let o=0;o<oct;o++){const fx=f*(1<<o),fy=Math.max(1,Math.round(f*ax))*(1<<o);a+=amp*vnoise(u*fx,v*fy,fx,fy,s+o*31);t+=amp;amp*=.5}return a/t}
/* pedrinhas: n pontos com raio r (px), domo arredondado; devolve o máximo (sem emenda) */
function stones(w,h,n,r0,r1,s,shape=1.6){const out=new Float32Array(w*h);
 for(let i=0;i<n;i++){const cx=hash(i,1,s)*w,cy=hash(i,2,s)*h,r=r0+(r1-r0)*Math.pow(hash(i,3,s),2),ht=.5+.5*hash(i,4,s),el=.7+.6*hash(i,5,s),an=hash(i,6,s)*Math.PI,ca=Math.cos(an),sa=Math.sin(an);
  const R=Math.ceil(r*1.4)+1;for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){const px=wrap(Math.floor(cx)+dx,w),py=wrap(Math.floor(cy)+dy,h);
   const ox=Math.floor(cx)+dx-cx,oy=Math.floor(cy)+dy-cy,u=(ox*ca+oy*sa)/el,v=(-ox*sa+oy*ca)*el,d=Math.hypot(u,v)/r;if(d>=1)continue;
   const val=ht*Math.pow(1-d*d,1/shape);const k=py*w+px;if(val>out[k])out[k]=val}}
 return out}
function field(w,h,fn){const a=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)a[y*w+x]=fn(x/w,y/h,x,y);return a}

/* ---------- superfícies do jogo (tamanho em metros = o mesmo do shader SURF, js/07-agua.js) ---------- */
const PRESETS={
 /* asfalto: brita (pedrinhas de 0,8–2,4 cm) no ligante + poros; quadro de 2 m */
 asfalto:{sizeX:2,sizeY:2,depth:.007,rough:.9,roughRange:.16,occ:.85,make(w,h){const st=stones(w,h,5200,1,3.1,11,2.2),st2=stones(w,h,2600,.7,1.6,12,1.4);
  return field(w,h,(u,v,x,y)=>{const i=y*w+x;const pit=hash(x,y,5)>.985?-.5:0;return .5*Math.max(st[i],st2[i]*.8)+.22*fbm(u,v,64,2,3)+.18*fbm(u,v,6,3,4)+pit*.25})}},
 /* calçada: concreto escovado, poros pequenos e algumas pedrinhas; quadro de 2 m */
 calcada:{sizeX:2,sizeY:2,depth:.003,rough:.86,roughRange:.16,occ:.5,make(w,h){const st=stones(w,h,700,.8,2,21,1.2);
  return field(w,h,(u,v,x,y)=>{const i=y*w+x;const brush=fbm(u,v,96,1,7,.08);const pore=hash(x,y,9)>.996?-.6:0;return .5*fbm(u,v,8,4,8)+.06*brush+.1*st[i]+.15*fbm(u,v,64,2,6)+pore*.2})}},
 /* areia: grãos + montinhos suaves (as ondas de vento continuam no shader) */
 areia:{sizeX:2,sizeY:2,depth:.0035,rough:.95,roughRange:.1,occ:.35,make(w,h){const st=stones(w,h,9000,.6,1.3,31,1);
  return field(w,h,(u,v,x,y)=>{const i=y*w+x;return .18*st[i]+.55*fbm(u,v,4,3,32)+.27*fbm(u,v,48,2,33)})}},
 /* tijolo: 4 tijolos de 0,5 m × 8 fiadas de 0,17 m (1,36 m), juntas fundas, bordas lascadas — bate com sfWall */
 tijolo:{sizeX:2,sizeY:1.36,depth:.015,rough:.88,roughRange:.2,occ:.65,make(w,h){const bw=w/4,bh=h/8;
  return field(w,h,(u,v,x,y)=>{const row=Math.floor(y/bh),uu=(x/bw+.5*(row%2)),fu=uu-Math.floor(uu),fv=y/bh-row,id=Math.floor(uu)%4;
   const ex=Math.min(fu,1-fu)*bw,ey=Math.min(fv,1-fv)*bh;const chip=(fbm(u,v,24,2,40)-.5)*.9;const e=Math.min(ex,ey)+chip;
   const mortar=1-Math.min(1,Math.max(0,(e-2.4)/1.4));const brick=.78+.12*hash(id,row,41)+.12*(fbm(u,v,32,3,42)-.5)+.08*(fbm(u,v,4,2,44+row)-.5);
   const sand=.18+.1*fbm(u,v,96,1,43);return mortar*sand+(1-mortar)*brick})}},
 /* reboco: chapisco (montinhos irregulares) + desgaste largo */
 reboco:{sizeX:2,sizeY:2,depth:.008,rough:.9,roughRange:.16,occ:.7,make(w,h){const st=stones(w,h,3800,1.2,3.2,51,.8);
  return field(w,h,(u,v,x,y)=>{const i=y*w+x;return .45*st[i]+.3*fbm(u,v,16,3,52)+.25*fbm(u,v,3,2,53)})}},
 /* concreto: placas de fôrma 2,4×1,2 m (juntas em s=0 e y=0/1,2 — bate com sfWall), marcas de tábua e poros */
 concreto:{sizeX:2.4,sizeY:2.4,depth:.016,rough:.84,roughRange:.2,occ:.8,make(w,h){
  return field(w,h,(u,v,x,y)=>{const jx=Math.min(x,w-x),jy=Math.min(y%(h/2),h/2-y%(h/2));const j=Math.min(jx,jy);const joint=1-Math.min(1,Math.max(0,(j-.6)/1.4));
   const board=.06*Math.sin(v*2*Math.PI*12+fbm(u,v,4,2,61)*3);const pore=hash(x,y,62)>.988?-.9:0;
   return .55+.25*fbm(u,v,8,4,63)+board+.12*fbm(u,v,64,1,64)+pore*.35-joint*1.1})}},
 /* genérico (v1 r20): reboco/concreto fino para tudo que não tem textura (telhado, meio-fio, peitoril, poste…); quadro de 1,5 m */
 generico:{sizeX:1.5,sizeY:1.5,depth:.004,rough:.88,roughRange:.16,occ:.6,make(w,h){const st=stones(w,h,2600,.8,2.2,71,1.1);
  return field(w,h,(u,v,x,y)=>{const i=y*w+x;const pit=hash(x,y,72)>.992?-.6:0;return .35*st[i]+.35*fbm(u,v,6,4,73)+.2*fbm(u,v,48,2,74)+pit*.3})}},
};
/* nome do preset → nome do arquivo do jogo (tex/pbr/) */
const GAME_FILE={asfalto:'asfalto',calcada:'calcada',areia:'areia',tijolo:'tijolo',reboco:'reboco',concreto:'concreto',generico:'generico'};

function toU8(a,f=v=>v){const o=new Uint8Array(a.length);for(let i=0;i<a.length;i++)o[i]=Math.max(0,Math.min(255,Math.round(f(a[i])*255)));return o}
function packGame(m,w,h,amt=1){const o=new Uint8Array(w*h*4);
 /* oclusão relativa: o percentil 70 vira 1 (parte lisa fica com o brilho de antes; só frestas e juntas escurecem) */
 const occ=new Float32Array(w*h);for(let i=0;i<w*h;i++)occ[i]=m.AO[i]*(.4+.6*m.CV[i]);const ref=Float32Array.from(occ).sort()[Math.floor(w*h*.7)]||1;
 for(let i=0;i<w*h;i++){o[i*4]=Math.round((m.N[i*3]*.5+.5)*255);o[i*4+1]=Math.round((m.N[i*3+1]*.5+.5)*255);
  o[i*4+2]=Math.round((1-amt*(1-Math.max(0,Math.min(1,occ[i]/ref))))*255);
  o[i*4+3]=Math.round(Math.max(.1,Math.min(.9,.5+(m.RG[i]-m.base)))*255)}
 return o}
function writeMaps(dir,name,H,w,h,m){const nrm=new Uint8Array(w*h*3);for(let i=0;i<w*h*3;i++)nrm[i]=Math.round((m.N[i]*.5+.5)*255);
 pngWrite(path.join(dir,name,'height.png'),w,h,1,toU8(H));pngWrite(path.join(dir,name,'normal.png'),w,h,3,nrm);
 pngWrite(path.join(dir,name,'ao.png'),w,h,1,toU8(m.AO));pngWrite(path.join(dir,name,'curvature.png'),w,h,1,toU8(m.C));
 pngWrite(path.join(dir,name,'cavity.png'),w,h,1,toU8(m.CV));pngWrite(path.join(dir,name,'roughness.png'),w,h,1,toU8(m.RG))}
function writePreview(dir,rows){const cols=['height','normal','ao','curvature','cavity','roughness'];
 const html=`<!doctype html><meta charset="utf-8"><title>PBR-GEN</title><style>body{background:#1d2126;color:#ddd;font:13px system-ui;margin:16px}h3{color:#f0c060;font-weight:500;margin:14px 0 4px}
 .r{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}.r div{font-size:12px}.r img{width:100%;image-rendering:auto;display:block;margin-top:3px;background:#000}</style>
 ${rows.map(r=>`<h3>${r.name} ${r.w}×${r.h} · ${r.sx} × ${r.sy} m · relevo ${(r.depth*1000).toFixed(1)} mm</h3><div class="r">${cols.map(c=>`<div>${c}<img src="${r.name}/${c}.png"></div>`).join('')}</div>`).join('\n')}`;
 fs.writeFileSync(path.join(dir,'previa.html'),html)}

function main(){const a=process.argv.slice(2),opt=k=>{const i=a.indexOf('--'+k);return i>=0?a[i+1]:undefined};
 const root=path.resolve(__dirname,'..'),rows=[];
 if(opt('in')){const out=opt('out')||'pbr-out',name=opt('name')||path.basename(opt('in'),'.png');const {w,h,hgt}=pngReadHeight(opt('in'));normalize01(hgt);
  const sx=+(opt('size')||2),o={sizeX:sx,sizeY:sx*h/w,depth:+(opt('depth')||.006),rough:+(opt('rough')||.85),roughRange:.2};
  const t=Date.now(),m=computeMaps(hgt,w,h,o);writeMaps(out,name,hgt,w,h,m);pngWrite(path.join(out,name,'pacote-jogo.png'),w,h,4,packGame(m,w,h));
  writePreview(out,[{name,w,h,sx:o.sizeX,sy:o.sizeY.toFixed(2),depth:o.depth}]);console.log(`${name}: ${w}×${h} em ${Date.now()-t} ms → ${out}/${name}/ (+ previa.html)`);return}
 const only=(opt('only')||'').split(',').filter(Boolean),maps=opt('maps'),N=+(opt('res')||256);
 for(const [name,p] of Object.entries(PRESETS)){if(only.length&&!only.includes(name))continue;const t=Date.now();
  const H=normalize01(p.make(N,N)),m=computeMaps(H,N,N,p);
  pngWrite(path.join(root,'tex/pbr',GAME_FILE[name]+'.png'),N,N,4,packGame(m,N,N,p.occ??1));
  if(maps){writeMaps(maps,name,H,N,N,m);rows.push({name,w:N,h:N,sx:p.sizeX,sy:p.sizeY,depth:p.depth})}
  console.log(`${name}: ${Date.now()-t} ms → tex/pbr/${GAME_FILE[name]}.png`)}
 if(maps)writePreview(maps,rows)}
if(require.main===module)main();
module.exports={computeMaps,pngWrite,pngReadHeight,PRESETS};
