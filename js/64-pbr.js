'use strict';
/* Coastal Chaos · js/64-pbr.js — PBR das texturas de canvas (v1 r21) e relevo genérico das superfícies sem textura.
   Script clássico (não é módulo): todos os js/NN-*.js dividem o mesmo escopo global e entram na ordem do index.html.

   1) ATLAS (pbrFromCanvas): as texturas que o jogo desenha em canvas pela seed (atlas de fachadas/janelas, atlas de superfícies
      — calçada com juntas de dilatação, grama, telhado — e as janelas abandonadas) ganham, NO LOADING, o mesmo tratamento do
      tools/pbr-gen.js: altura (por cor/tom) → normal (Sobel em metros), oclusão (média borrada − altura: frestas e juntas)
      e aspereza (vidro liso). Sai uma DataTexture RGBA do mesmo tamanho/arranjo do atlas (R,G = normal · B = oclusão · A = aspereza).
      mapPbrPatch(mat,tex,uv) lê ela no shader que o material já tem (mesmo programa, compilado no loading) e perturba a normal
      pela base tirada das derivadas da UV (como o three faz sem tangentes).
   2) GENÉRICO (pbrGenericChunks): todo MeshStandard SEM textura (telhado plano, meio-fio, peitoril, poste, banco, placas…) ganha
      relevo fino de reboco/concreto (tex/pbr/generico.png) projetado no plano do mundo mais perto da face. Entra direto no
      ShaderChunk, igual ao GRÃO: nenhum programa novo. Fica de fora quem tem NO_GZ (SURF, lataria, água, boneco) ou map.
   Chave: a mesma do SURF/GRÃO (Gráficos › Texturas de areia, asfalto e prédios → sfOn); força em SURF.U.sfPb.
   Remover: tirar as chamadas mapPbrPatch no generateCity (js/10) e o bloco pbrGenericChunks daqui (CONTEXT §2b). */

/* ---------- mapas a partir da altura (mesma conta do tools/pbr-gen.js, versão rápida para o loading) ---------- */
function pbrBox(src,w,h,r,wrap){if(r<1)return Float32Array.from(src);const tmp=new Float32Array(w*h),out=new Float32Array(w*h),n=2*r+1;
 const W=wrap?(i,m)=>((i%m)+m)%m:(i,m)=>i<0?0:i>=m?m-1:i;
 for(let y=0;y<h;y++){const o=y*w;let s=0;for(let k=-r;k<=r;k++)s+=src[o+W(k,w)];for(let x=0;x<w;x++){tmp[o+x]=s/n;s+=src[o+W(x+r+1,w)]-src[o+W(x-r,w)]}}
 for(let x=0;x<w;x++){let s=0;for(let k=-r;k<=r;k++)s+=tmp[W(k,h)*w+x];for(let y=0;y<h;y++){out[y*w+x]=s/n;s+=tmp[W(y+r+1,h)*w+x]-tmp[W(y-r,h)*w+x]}}
 return out}
/* H: altura 0..1 com a linha 0 EMBAIXO (v para cima, como a UV do three). o: mx,my = metros por pixel, depth = metros do 0 ao 1,
   soft = borrão da altura (bisel), wrap = repete nas bordas, occ = força da oclusão (0..1), rough(i) = desvio de aspereza do texel. */
function pbrPackHeight(H,w,h,o){const out=new Uint8Array(w*h*4),D=o.depth,mx=o.mx,my=o.my,wrap=!!o.wrap;
 if(o.soft)H=pbrBox(H,w,h,o.soft,wrap);
 const at=wrap?(x,y)=>H[(((y%h)+h)%h)*w+(((x%w)+w)%w)]:(x,y)=>H[(y<0?0:y>=h?h-1:y)*w+(x<0?0:x>=w?w-1:x)];
 const B1=pbrBox(H,w,h,2,wrap),B2=pbrBox(H,w,h,6,wrap);
 let mo=0;const tmp=new Float32Array(w*h);for(let i=0;i<w*h;i++){const c=Math.max(0,B1[i]-H[i])*.65+Math.max(0,B2[i]-H[i])*.35;tmp[i]=c;if(c>mo)mo=c}
 const ok=mo>1e-6?(o.occ??.8)/mo:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;
  const gx=((at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1))-(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)))/(8*mx)*D,
        gy=((at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1))-(at(x-1,y-1)+2*at(x,y-1)+at(x+1,y-1)))/(8*my)*D; /* linha cresce = v cresce (para cima) */
  const l=Math.hypot(gx,gy,1);out[i*4]=Math.round((-gx/l*.5+.5)*255);out[i*4+1]=Math.round((-gy/l*.5+.5)*255);
  out[i*4+2]=Math.round(Math.max(0,1-Math.min(1,tmp[i]*ok*1.6))*255);
  out[i*4+3]=Math.round(Math.max(.02,Math.min(.98,.5+(o.rough?o.rough(i):0)+Math.min(1,tmp[i]*ok)*.25))*255)} /* fresta = mais áspera */
 return out}
/* canvas do atlas → DataTexture PBR. height(r,g,b) 0..255 → altura 0..1; roughOf(r,g,b) → desvio de aspereza */
function pbrFromCanvas(cv,o){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data,H=new Float32Array(w*h),RO=o.roughOf?new Float32Array(w*h):null;
 for(let y=0;y<h;y++){const sy=h-1-y;for(let x=0;x<w;x++){const j=(sy*w+x)*4,i=y*w+x,r=src[j],g=src[j+1],b=src[j+2];H[i]=o.height(r,g,b);if(RO)RO[i]=o.roughOf(r,g,b)}}
 const data=pbrPackHeight(H,w,h,{...o,rough:RO?i=>RO[i]:null});
 const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);t.wrapS=t.wrapT=o.wrap?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;
 t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.flipY=false;t.anisotropy=o.aniso||2;t.needsUpdate=true;return t}

/* fachada/janelas: tom → altura (parede lisa .55, moldura/peitoril saltados, caixilho, vidro afundado) */
function pbrWinHeight(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(r*.3+g*.59+b*.11)/255;
 if(b>r+4&&l<.6)return .06;             /* vidro (azulado e escuro) */
 if(mx-mn>40)return .06;                  /* vidro aceso à noite (cor forte) */
 if(l>.86)return .55;                     /* parede lisa (branca no map; a sujeirinha de 2×2 px não conta) */
 if(l>.7)return r-b>=14?.08:.92;          /* cortina (bege, atrás do vidro) × moldura/peitoril claros */
 if(l>.45)return .8;                      /* caixilho/marco */
 if(l>.2)return .62;                      /* faixa escura (pele de vidro) */
 return .2}
function pbrWinRough(r,g,b){const h=pbrWinHeight(r,g,b);return h<.1?-.47:h>.9?-.06:0} /* vidro: aspereza ~.04 (lustroso) */
/* tom → altura (escuro = fundo): calçada com juntas, telhado, grama, janelas abandonadas */
function pbrLumHeight(r,g,b){return (r*.3+g*.59+b*.11)/255}

/* ---------- materiais SEM luz (MeshBasic: placas, letreiros, outdoors) ---------- */
/* Sem luz não existe normal map. O que dá para fazer é o que o gerador faria "assado": relevo da altura (tom × alfa) iluminado
   por uma luz fixa de cima/esquerda + oclusão nas frestas, gravado no próprio canvas no loading (nenhum shader). k = força. */
function pbrBakeCanvas(cv,k=1){const w=cv.width,h=cv.height,g=cv.getContext('2d'),id=g.getImageData(0,0,w,h),d=id.data,H=new Float32Array(w*h);
 for(let i=0;i<w*h;i++){const j=i*4;H[i]=(d[j]*.3+d[j+1]*.59+d[j+2]*.11)/255*(d[j+3]/255)}
 const S=pbrBox(H,w,h,1,false),B=pbrBox(H,w,h,4,false),at=(x,y)=>S[(y<0?0:y>=h?h-1:y)*w+(x<0?0:x>=w?w-1:x)];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4;if(d[j+3]<8)continue;
  const gx=at(x+1,y)-at(x-1,y),gy=at(x,y+1)-at(x,y-1);           /* gy: cresce para baixo = borda de cima de algo saltado */
  const lit=Math.max(-.35,Math.min(.35,(gy*1.+gx*.6)*2.2*k)),cav=Math.max(0,B[i]-S[i])*1.4*k,f=Math.max(.55,1+lit-cav);
  d[j]=Math.min(255,d[j]*f);d[j+1]=Math.min(255,d[j+1]*f);d[j+2]=Math.min(255,d[j+2]*f)}
 g.putImageData(id,0,0);return cv}

/* ---------- shader: lê o atlas PBR na UV do material e perturba a normal (base pelas derivadas) ---------- */
const MAPPB_GLSL=`float pmAO=1.;vec3 pmN0=vec3(0.,0.,1.);
vec3 pmPerturb(vec3 N,vec3 pos,vec2 uv,vec2 d){vec3 q0=dFdx(pos),q1=dFdy(pos);vec2 s0=dFdx(uv),s1=dFdy(uv);
 vec3 q1p=cross(q1,N),q0p=cross(N,q0);vec3 T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y;float det=max(dot(T,T),dot(B,B));
 if(det<=0.)return N;float sc=inversesqrt(det);float z=sqrt(max(1.-dot(d,d),0.));return normalize(T*(d.x*sc)+B*(d.y*sc)+N*z);}
`;
/* uvS = expressão da UV para LER o atlas (ex.: atlasUV do atlas de superfícies); uvD = UV contínua para a base (derivadas) */
function mapPbrPatch(mat,texU,uvS='vUv',uvD='vUv',kExpr='1.'){if(!mat||mat.userData.mapPb)return mat;mat.userData.mapPb=true;const old=mat.onBeforeCompile,key=(mat.customProgramCacheKey&&mat.customProgramCacheKey())||'';
 mat.onBeforeCompile=function(sh,r){if(old)old.call(this,sh,r);if(!SURF.U.sfPb)return;sh.uniforms.sfPbM=texU;sh.uniforms.sfPb=SURF.U.sfPb;sh.uniforms.sfOn=SURF.U.sfOn;
  let F=sh.fragmentShader;if(F.indexOf('#include <normal_fragment_maps>')<0||F.indexOf('#include <aomap_fragment>')<0){console.warn('mapPbrPatch: shader sem os pontos');return}
  const decl=(F.indexOf('uniform vec4 sfPb;')<0?'uniform vec4 sfPb;':'')+(F.indexOf('uniform float sfOn;')<0?'uniform float sfOn;':'')+'uniform sampler2D sfPbM;\n'+MAPPB_GLSL;
  F=F.replace('void main() {',decl+'void main() {');
  F=F.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #ifdef USE_UV
   {pmN0=normal;float pmK=(${kExpr})*sfOn*sfPb.x;if(pmK>.001){vec4 pq=texture2D(sfPbM,${uvS});vec2 pd=pq.rg*2.-1.;
    /* zona morta: texel plano (vidro, parede lisa) não mexe na normal — a base por derivada (blocos de 2×2 px) chiava no reflexo */
    if(dot(pd,pd)>.0009)normal=pmPerturb(normal,-vViewPosition,${uvD},pd*min(pmK,1.));
    float pmGl=1.-smoothstep(.1,.2,pq.a); /* vidro (aspereza baixa no atlas): sem oclusão, senão fica fosco */
    pmAO=mix(mix(1.,pq.b,min(1.,(${kExpr})*sfOn*sfPb.y)),1.,pmGl);diffuseColor.rgb*=mix(1.,pmAO,.4);roughnessFactor=clamp(roughnessFactor+(pq.a-.5)*2.*sfOn*sfPb.z,.04,1.);}}
   #endif`);
  F=F.replace('#include <aomap_fragment>','#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=pmAO;');
  /* reflexo/cômodo do vidro (winReflPatch) usa a normal de antes do relevo: vidro é plano, e a borda da moldura chiava no reflexo */
  F=F.split('wrN=normalize(inverseTransformDirection(normal,viewMatrix));').join('wrN=normalize(inverseTransformDirection(pmN0,viewMatrix));');
  sh.fragmentShader=F};
 mat.customProgramCacheKey=()=>key+'|mapPb';mat.needsUpdate=true;return mat}

/* ---------- atlas do mundo atual (chamado no generateCity, antes de montar os chunks) ---------- */
const PBA={win:{value:null},sur:{value:null},ab:{value:null}};
/* textura neutra (relevo zero) enquanto o atlas não existe ou se a montagem falhar: sampler nunca fica sem textura (preto = normal torta) */
const PBA_FLAT=(()=>{const t=new THREE.DataTexture(new Uint8Array([128,128,255,128]),1,1,THREE.RGBAFormat);t.needsUpdate=true;return t})();
for(const k in PBA)PBA[k].value=PBA_FLAT;
function pbrCityAtlases(wtMap,surTex,abTex){const t0=performance.now();for(const k in PBA)PBA[k].value=PBA_FLAT;
 try{PBA.win.value=pbrFromCanvas(wtMap.image,{height:pbrWinHeight,roughOf:pbrWinRough,mx:3.5/32,my:3.2/32,depth:.07,soft:1,wrap:true,occ:.55,aniso:4})}catch(e){console.warn('PBR janelas',e)}
 try{PBA.sur.value=pbrFromCanvas(surTex.image,{height:pbrLumHeight,mx:2/128,my:2/128,depth:.07,soft:1,wrap:false,occ:.9})}catch(e){console.warn('PBR superfícies',e)}
 try{PBA.ab.value=pbrFromCanvas(abTex.image,{height:pbrLumHeight,mx:.11,my:.1,depth:.08,soft:1,wrap:true,occ:.8,aniso:4})}catch(e){console.warn('PBR abandonadas',e)}
 const ms=performance.now()-t0;if(typeof city!=='undefined'&&city&&city.mats)for(const k of ['win','sur','ab'])if(PBA[k].value&&PBA[k].value!==PBA_FLAT)city.mats.push(PBA[k].value);
 PBR.atlasMs=Math.round(ms);return ms}

/* ---------- relevo genérico nas superfícies sem textura (ShaderChunk, sem programa novo) ---------- */
(function pbrGenericChunks(){try{
 const C=THREE.ShaderChunk,L=THREE.ShaderLib,T=PBR.T.gen||null;if(!T)return;
 /* o three clona os uniforms do ShaderLib por material (e clonaria a textura = uma cópia na GPU por material): esta devolve ela mesma */
 T.value.clone=function(){return this};
 const G='#if defined(GZ_AUTO)&&!defined(NO_GZ)&&!defined(USE_MAP)&&defined(STANDARD)\n';
 C.color_pars_fragment+='\n'+G+'uniform sampler2D gpbT;uniform vec4 gpbK;float gpAO=1.;\n#endif\n';
 C.normal_fragment_maps+='\n'+G+`{float gk=step(.5,gzA.x)*(1.-smoothstep(40.,70.,length(vGzV)));if(gk>.01&&diffuseColor.a>.5){vec3 wn=inverseTransformDirection(normal,viewMatrix);vec3 a=abs(wn);
  vec2 uv;vec3 Tw,Bw;if(a.y>=a.x&&a.y>=a.z){uv=vGzW.xz;Tw=vec3(1.,0.,0.);Bw=vec3(0.,0.,1.);}else if(a.x>=a.z){uv=vec2(vGzW.z,vGzW.y);Tw=vec3(0.,0.,1.);Bw=vec3(0.,1.,0.);}else{uv=vGzW.xy;Tw=vec3(1.,0.,0.);Bw=vec3(0.,1.,0.);}
  vec4 q=texture2D(gpbT,uv*(1./1.5));vec2 d=(q.rg*2.-1.)*gk*gpbK.x*.8;vec3 nw=normalize(wn+Tw*d.x-Bw*d.y);
  normal=normalize((viewMatrix*vec4(nw,0.)).xyz);gpAO=mix(1.,q.b,gk*gpbK.y*.8);diffuseColor.rgb*=mix(1.,gpAO,.4);roughnessFactor=clamp(roughnessFactor+(q.a-.5)*gk*gpbK.z,.04,1.);}}
#endif\n`;
 C.aomap_fragment+='\n'+G+'reflectedLight.indirectDiffuse*=gpAO;\n#endif\n';
 for(const n of ['standard','physical']){const u=L[n]&&L[n].uniforms;if(u){u.gpbT=T;u.gpbK={value:SURF.U.sfPb.value}}}
 /* gpbK: o clone dos uniforms copiaria o Vector4; este clone devolve o próprio (segue SURF.U.sfPb). Liga/desliga pelo gzA.x (GRÃO, mesma chave) */
 SURF.U.sfPb.value.clone=function(){return this};
}catch(e){console.warn('pbrGenericChunks',e)}})();
if(typeof module!=='undefined')module.exports={pbrPackHeight};
