import * as T from './vendor/three.module.js';
let active=null;
export function closeGallery(){if(active){const a=active;active=null;a.cleanup();}}
function wrap(ctx,s,x,y,w,step,max=7){let l='',n=0;for(const word of String(s).split(' ')){const t=l?l+' '+word:word;if(ctx.measureText(t).width>w&&l){ctx.fillText(l,x,y);y+=step;l=word;if(++n>=max-1)break;}else l=t;}if(l)ctx.fillText(l,x,y);return y+step;}
export async function mountGallery(container,exhibits,initial=0){
 closeGallery();
 const status=container.querySelector('.gallery-status'), mount=container.querySelector('.gallery-canvas');
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true});}catch(e){status.textContent='3D rendering unavailable. All exhibits remain readable below.';return;}
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(51,1,.01,100), root=new T.Group();scene.add(root);camera.position.set(0,1.6,0);
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');renderer.setClearColor(0x101510,1);mount.append(renderer.domElement);
 const panels=[], disposables=[];const N=exhibits.length, radius=Math.max(4.1,N*.5);let yaw=0,idx=initial,session=null,drag=false,px=0,closed=false;
 const label=container.querySelector('.gallery-label');
 function panel(e,i){
  const cv=document.createElement('canvas');cv.width=1280;cv.height=960;const c=cv.getContext('2d');
  c.fillStyle='#111510';c.fillRect(0,0,1280,960);c.fillStyle='#c9ff36';c.fillRect(0,0,1280,45);c.fillStyle='#c9ff36';c.font='bold 35px sans-serif';c.fillText(e.kicker.toUpperCase(),54,100);c.fillStyle='#fff';c.font='bold 68px sans-serif';let y=wrap(c,e.title,54,183,1160,74,3);
  c.fillStyle='#c9ff36';c.font='bold 47px sans-serif';y=wrap(c,e.stat||'',54,y+35,1160,55,2);
  c.fillStyle='#eee';c.font='40px sans-serif';y=wrap(c,e.body,54,y+28,1160,51,8);
  c.fillStyle='#c9ff36';c.font='bold 25px sans-serif';c.fillText('BEST BUDZ  •  2027  /  '+String(i+1).padStart(2,'0'),54,912);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});const geo=new T.PlaneGeometry(2.55,1.91);const mesh=new T.Mesh(geo,mat);const a=i*2*Math.PI/N;mesh.position.set(radius*Math.sin(a),1.6,-radius*Math.cos(a));mesh.rotation.y=-a;
  root.add(mesh);panels.push(mesh);disposables.push(tex,mat,geo);
 }
 exhibits.forEach(panel);
 const floor=new T.GridHelper(24,24,0x517337,0x253822);floor.position.y=-.5;scene.add(floor);
 const ring=new T.Mesh(new T.RingGeometry(3.4,3.45,90),new T.MeshBasicMaterial({color:0xc9ff36,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-.48;scene.add(ring);
 function focus(i){idx=(i+N)%N;yaw=idx*2*Math.PI/N;camera.rotation.y=-yaw;root.rotation.y=session?yaw:0;label.textContent=(idx+1)+' / '+N+'  •  '+exhibits[idx].title; }
 focus(initial);
 function resize(){const w=mount.clientWidth,h=mount.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
 let ro=new ResizeObserver(resize);ro.observe(mount);resize();
 const choose=d=>focus(idx+d);
 container.querySelector('.prev').onclick=()=>choose(-1);container.querySelector('.next').onclick=()=>choose(1);
 const cvs=renderer.domElement;cvs.style.touchAction='none';cvs.addEventListener('pointerdown',e=>{drag=true;px=e.clientX;cvs.setPointerCapture(e.pointerId)});cvs.addEventListener('pointermove',e=>{if(drag&&!session){yaw+=(px-e.clientX)*.005;px=e.clientX;camera.rotation.y=-yaw;}});cvs.addEventListener('pointerup',()=>{drag=false;idx=((Math.round(yaw*N/(2*Math.PI))%N)+N)%N;label.textContent=(idx+1)+' / '+N+'  •  '+exhibits[idx].title;});
 const vr=container.querySelector('.enter-vr'),ar=container.querySelector('.enter-ar');
 const test=async(mode,button)=>{try{button.disabled=!(await navigator.xr?.isSessionSupported(mode));}catch{button.disabled=true;}};
 test('immersive-vr',vr);test('immersive-ar',ar);
 async function enter(mode){try{if(session)return;const s=await navigator.xr.requestSession(mode,{optionalFeatures:['local-floor']});if(closed){await s.end();return;}session=s;const old=idx;floor.visible=mode!=='immersive-ar';ring.visible=floor.visible;renderer.setClearColor(0x000000,mode==='immersive-ar'?0:1);renderer.xr.setReferenceSpaceType('local');camera.position.set(0,0,0);camera.rotation.set(0,0,0);root.position.y=-1.6;root.rotation.y=old*2*Math.PI/N;
 for(let j=0;j<2;j++){const controller=renderer.xr.getController(j);scene.add(controller);controller.onselect=()=>{};controller.addEventListener('select',()=>choose(1));}
 s.addEventListener('end',()=>{session=null;root.position.y=0;root.rotation.y=0;camera.position.set(0,1.6,0);floor.visible=true;ring.visible=true;renderer.setClearColor(0x101510,1);focus(idx);status.textContent='Immersive session ended. Desktop gallery remains available.';});
 await renderer.xr.setSession(s);status.textContent=mode==='immersive-ar'?'Immersive AR active: panels are positioned around the session origin.':'Immersive VR active. Look around; controller trigger advances to the next exhibit.';
 }catch(e){status.textContent='Immersive session unavailable or permission declined. Continue in 3D preview.';}}
 vr.onclick=()=>enter('immersive-vr');ar.onclick=()=>enter('immersive-ar');
 renderer.setAnimationLoop(()=>renderer.render(scene,camera));status.textContent='Drag to look around, or use Previous / Next. Headset buttons activate only when supported.';
 active={cleanup(){closed=true;ro.disconnect();renderer.setAnimationLoop(null);if(session)session.end().catch(()=>{});disposables.forEach(x=>x.dispose());floor.geometry.dispose();floor.material.dispose();ring.geometry.dispose();ring.material.dispose();renderer.dispose();mount.replaceChildren();}};
}
