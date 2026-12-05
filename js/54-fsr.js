'use strict';
/* Coastal Chaos · js/54-fsr.js — AMD FidelityFX Super Resolution 1 (v1 r154, José).
   O jogador baixa a RESOLUÇÃO INTERNA e liga o FSR no botão logo abaixo da barra. Com FSR ligado e resolução < 100%:
   - o canvas fica na resolução da tela (BASE_PIXEL_RATIO) e o jogo desenha num alvo menor (FSR.rt, MSAA 4× como o canvas);
   - EASU (ampliação que segue as bordas, 12 amostras) leva a imagem para a resolução da tela (FSR.mid);
   - RCAS (nitidez adaptativa, 5 amostras, 0,2 stop) desenha no canvas.
   Como: durante o render() do quadro, setRenderTarget(null) vira setRenderTarget(FSR.rt) e getRenderTarget() devolve null para
   ele (quem salva/restaura o alvo, o composer com bloom/lente e a oclusão js/67 continuam achando que é a tela). Composer e bloom
   ficam na resolução interna (composer.setPixelRatio em applyRenderScale, js/02). Fora do render() nada muda.
   Mesmo programa de cena dentro e fora do FSR (sem tone mapping, saída linear: o three não recompila nada ao ligar).
   Shaders EASU/RCAS compilados no loading (fsrPreload, chamado pelo js/56). Desligar: S.fsr=false (opção). Tabela §2b. */
const FSR={rt:null,mid:null,scene:null,cam:null,quad:null,easu:null,rcas:null,act:false,inFrame:false,inW:1,inH:1,outW:1,outH:1,sharp:.2,ms:0,msN:0,
 setRT0:null,getRT0:null};
/* ---- shaders (porte GLSL do ffx_fsr1.h, versão sem half/gather; entrada já em espaço de tela, como o FSR pede) ---- */
const FSR_VS='void main(){gl_Position=vec4(position.xy,0.,1.);}';
const FSR_EASU_FS=`precision highp float;precision highp int;
uniform sampler2D tIn;uniform vec2 inSize,outSize;
vec3 F(ivec2 p){return texelFetch(tIn,clamp(p,ivec2(0),ivec2(inSize)-1),0).rgb;}
float L(vec3 c){return c.b*.5+(c.r*.5+c.g);}
void eSet(inout vec2 dir,inout float len,float w,float lA,float lB,float lC,float lD,float lE){
 float lenX=max(abs(lD-lC),abs(lC-lB)),dirX=lD-lB;dir.x+=dirX*w;lenX=clamp(abs(dirX)/max(lenX,1e-5),0.,1.);lenX*=lenX;len+=lenX*w;
 float lenY=max(abs(lE-lC),abs(lC-lA)),dirY=lE-lA;dir.y+=dirY*w;lenY=clamp(abs(dirY)/max(lenY,1e-5),0.,1.);lenY*=lenY;len+=lenY*w;}
void eTap(inout vec3 aC,inout float aW,vec2 off,vec2 dir,vec2 len2,float lob,float clp,vec3 c){
 vec2 v=vec2(dot(off,dir),dot(off,vec2(-dir.y,dir.x)))*len2;float d2=min(dot(v,v),clp);
 float wB=.4*d2-1.,wA=lob*d2-1.;wB*=wB;wA*=wA;wB=1.5625*wB-.5625;float w=wB*wA;aC+=c*w;aW+=w;}
void main(){
 vec2 pp=gl_FragCoord.xy*(inSize/outSize)-.5,fp=floor(pp);pp-=fp;ivec2 i=ivec2(fp);
 vec3 b=F(i+ivec2(0,-1)),c=F(i+ivec2(1,-1)),e=F(i+ivec2(-1,0)),f=F(i),g=F(i+ivec2(1,0)),h=F(i+ivec2(2,0)),
  ii=F(i+ivec2(-1,1)),j=F(i+ivec2(0,1)),k=F(i+ivec2(1,1)),l=F(i+ivec2(2,1)),n=F(i+ivec2(0,2)),o=F(i+ivec2(1,2));
 float bL=L(b),cL=L(c),eL=L(e),fL=L(f),gL=L(g),hL=L(h),iL=L(ii),jL=L(j),kL=L(k),lL=L(l),nL=L(n),oL=L(o);
 vec2 dir=vec2(0.);float len=0.;
 eSet(dir,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);eSet(dir,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);
 eSet(dir,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);eSet(dir,len,pp.x*pp.y,gL,jL,kL,lL,oL);
 float dR=dot(dir,dir);bool zro=dR<1./32768.;dR=zro?1.:inversesqrt(dR);if(zro)dir.x=1.;dir*=dR;
 len*=.5;len*=len;float st=dot(dir,dir)/max(abs(dir.x),abs(dir.y));
 vec2 len2=vec2(1.+(st-1.)*len,1.-.5*len);float lob=.5+((1./4.-.04)-.5)*len,clp=1./lob;
 vec3 aC=vec3(0.);float aW=0.;
 eTap(aC,aW,vec2(0.,-1.)-pp,dir,len2,lob,clp,b);eTap(aC,aW,vec2(1.,-1.)-pp,dir,len2,lob,clp,c);
 eTap(aC,aW,vec2(-1.,1.)-pp,dir,len2,lob,clp,ii);eTap(aC,aW,vec2(0.,1.)-pp,dir,len2,lob,clp,j);
 eTap(aC,aW,vec2(0.,0.)-pp,dir,len2,lob,clp,f);eTap(aC,aW,vec2(-1.,0.)-pp,dir,len2,lob,clp,e);
 eTap(aC,aW,vec2(1.,1.)-pp,dir,len2,lob,clp,k);eTap(aC,aW,vec2(2.,1.)-pp,dir,len2,lob,clp,l);
 eTap(aC,aW,vec2(2.,0.)-pp,dir,len2,lob,clp,h);eTap(aC,aW,vec2(1.,0.)-pp,dir,len2,lob,clp,g);
 eTap(aC,aW,vec2(1.,2.)-pp,dir,len2,lob,clp,o);eTap(aC,aW,vec2(0.,2.)-pp,dir,len2,lob,clp,n);
 vec3 mn=min(min(f,g),min(j,k)),mx=max(max(f,g),max(j,k));
 gl_FragColor=vec4(clamp(aC/max(aW,1e-5),mn,mx),1.);}`;
const FSR_RCAS_FS=`precision highp float;precision highp int;
uniform sampler2D tIn;uniform vec2 outSize;uniform float con;
vec3 F(ivec2 p){return texelFetch(tIn,clamp(p,ivec2(0),ivec2(outSize)-1),0).rgb;}
float L(vec3 c){return c.b*.5+(c.r*.5+c.g);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);
 vec3 b=F(p+ivec2(0,-1)),d=F(p+ivec2(-1,0)),e=F(p),f=F(p+ivec2(1,0)),h=F(p+ivec2(0,1));
 float bL=L(b),dL=L(d),eL=L(e),fL=L(f),hL=L(h);
 float nz=.25*(bL+dL+fL+hL)-eL;nz=clamp(abs(nz)/max(max(max(bL,dL),max(eL,max(fL,hL)))-min(min(bL,dL),min(eL,min(fL,hL))),1e-5),0.,1.);nz=-.5*nz+1.;
 vec3 mn4=min(min(b,d),min(f,h)),mx4=max(max(b,d),max(f,h));
 vec3 hitMin=min(mn4,e)/max(4.*mx4,vec3(1e-5)),hitMax=(1.-max(mx4,e))/min(4.*mn4-4.,vec3(-1e-5));
 vec3 lr=max(-hitMin,hitMax);float lobe=max(-(.25-1./16.),min(max(lr.r,max(lr.g,lr.b)),0.))*con;lobe*=nz;
 gl_FragColor=vec4((lobe*(b+d+h+f)+e)/(4.*lobe+1.),1.);}`;
function fsrInit(){if(FSR.scene)return true;if(!renderer.capabilities.isWebGL2)return false;
 const mk=(fs,u)=>{const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:FSR_VS,fragmentShader:fs,depthTest:false,depthWrite:false});m.userData.cached=true;return m};
 FSR.easu=mk(FSR_EASU_FS,{tIn:{value:null},inSize:{value:new THREE.Vector2(1,1)},outSize:{value:new THREE.Vector2(1,1)}});
 FSR.rcas=mk(FSR_RCAS_FS,{tIn:{value:null},outSize:{value:new THREE.Vector2(1,1)},con:{value:Math.pow(2,-FSR.sharp)}});
 FSR.scene=new THREE.Scene();FSR.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 FSR.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),FSR.easu);FSR.quad.frustumCulled=false;FSR.scene.add(FSR.quad);
 FSR.scene.matrixWorldAutoUpdate=true;return true}
/* chamado pelo applyRenderScale (js/02): decide se o FSR age e acerta os tamanhos */
function fsrWant(){return S.fsr===true&&renderScale01()<.995&&!(typeof GL_LOST!=='undefined'&&GL_LOST)}
function fsrResize(on,pr){FSR.act=false;if(!on||!fsrInit())return false;
 const iw=Math.max(1,Math.round(innerWidth*pr)),ih=Math.max(1,Math.round(innerHeight*pr)),db=renderer.getDrawingBufferSize(new THREE.Vector2()),ow=Math.max(1,db.x|0),oh=Math.max(1,db.y|0);
 if(!FSR.rt){FSR.rt=new THREE.WebGLRenderTarget(iw,ih,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:true,stencilBuffer:false,samples:4});
  FSR.mid=new THREE.WebGLRenderTarget(ow,oh,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,stencilBuffer:false})}
 if(FSR.inW!==iw||FSR.inH!==ih){FSR.rt.setSize(iw,ih);FSR.inW=iw;FSR.inH=ih}
 if(FSR.outW!==ow||FSR.outH!==oh){FSR.mid.setSize(ow,oh);FSR.outW=ow;FSR.outH=oh}
 FSR.easu.uniforms.inSize.value.set(iw,ih);FSR.easu.uniforms.outSize.value.set(ow,oh);FSR.easu.uniforms.tIn.value=FSR.rt.texture;
 FSR.rcas.uniforms.outSize.value.set(ow,oh);FSR.rcas.uniforms.tIn.value=FSR.mid.texture;
 FSR.act=true;return true}
/* altura interna (efeitos que medem pixel da tela, ex.: IMPOSSIBLETOSEE js/38) */
function fsrInH(){return FSR.act?FSR.inH:renderer.domElement.height}
/* redireciono do alvo "tela" só durante o quadro */
{const s0=renderer.setRenderTarget,g0=renderer.getRenderTarget;FSR.setRT0=s0.bind(renderer);FSR.getRT0=g0.bind(renderer);
 renderer.setRenderTarget=function(t,a,b){return s0.call(this,(t==null&&FSR.inFrame)?FSR.rt:t,a,b)};
 renderer.getRenderTarget=function(){const t=g0.call(this);return(FSR.inFrame&&t===FSR.rt)?null:t}}
function fsrPost(){const t0=performance.now(),ac=renderer.autoClear;renderer.autoClear=false;
 try{FSR.quad.material=FSR.easu;FSR.setRT0(FSR.mid);renderer.render(FSR.scene,FSR.cam);
  FSR.quad.material=FSR.rcas;FSR.setRT0(null);renderer.render(FSR.scene,FSR.cam)}
 finally{renderer.autoClear=ac;FSR.setRT0(null)}
 const dt=performance.now()-t0;FSR.ms=FSR.msN?FSR.ms*.95+dt*.05:dt;FSR.msN++}
render=(f=>function(){
 if(!FSR.act||!FSR.rt||GL_LOST)return f.apply(this,arguments);
 let r;FSR.inFrame=true;FSR.setRT0(FSR.rt);
 try{r=f.apply(this,arguments)}finally{FSR.inFrame=false;FSR.setRT0(null)}
 try{fsrPost()}catch(e){console.error('[fsr]',e);S.fsr=false;applyRenderScale()}
 return r})(render);
/* pré-carga: os dois programas ficam prontos no loading, ligado ou não */
function fsrPreload(){if(!fsrInit())return;const old=FSR.getRT0();
 try{for(const m of [FSR.easu,FSR.rcas]){FSR.quad.material=m;renderer.compile(FSR.scene,FSR.cam)}}catch(e){console.warn('fsrPreload',e)}finally{FSR.setRT0(old)}}
/* interface: botão logo abaixo da barra RESOLUÇÃO INTERNA */
function fsrUI(){const e=$('#optFsr');if(e)e.checked=S.fsr===true;const o=$('#renderScaleOut');if(o)o.textContent=Math.round(S.renderScale??100)+'%'+(FSR.act?' · FSR':'')}
{const e=$('#optFsr');if(e)e.addEventListener('change',()=>{S.fsr=e.checked;applyRenderScale();saveCfg()})}
