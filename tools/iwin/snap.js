window.IWSNAP=(o)=>{o=o||{};const f0=PL.face||[0,-1],f=o.rev?[-f0[0],-f0[1]]:f0,back=o.back??1.6,x=PL.x-f[0]*back+(o.dx||0),z=PL.z-f[1]*back+(o.dz||0),y=o.y??1.65;
 camera.fov=o.fov||72;camera.updateProjectionMatrix();camera.position.set(x,y,z);const lx=x+f[0]*10,lz=z+f[1]*10;camera.lookAt(lx,y+(o.dy||0),lz);camera.updateMatrixWorld();
 PL.sp.visible=false;PL.sh.visible=false;for(const a of [SHOP.arrIn,AMMO.inArrow,BANK.arrIn,CAS.arrIn,CAS.arrClubIn,HEIST.pawnArrIn,MOTEL.arrIn,MALL.arrIn,JAIL.arrowIn,typeof BURG!=='undefined'&&BURG.arrIn])if(a)a.visible=false;
 const hid=[];if(o.near)for(const q of peds){if(q.sp&&q.sp.visible&&Math.hypot(q.x-x,q.z-z)<o.near){q.sp.visible=false;if(q.sh)q.sh.visible=false;hid.push(q)}}
 if(HELD&&HELD.g)HELD.g.visible=false;
 const uc=updateCamera;updateCamera=()=>{};try{render()}finally{updateCamera=uc}
 const r=renderer.domElement.toDataURL('image/png');camera.fov=o.fov0||camera.fov;return r};
