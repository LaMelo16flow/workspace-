// 3D preview for models and textures. Needs vendor/three-bundle.js (global THREE3).
// files = [{name, blob}]. Nothing is fetched: every file is read from the blobs given.
window.Viewer3D=function(canvas){
  const T=THREE3, base=n=>{n=String(n);try{n=decodeURIComponent(n)}catch{}return n.split(/[\\/]/).pop().toLowerCase()};
  const r=new T.WebGLRenderer({canvas,antialias:true});
  r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.01,1000),ctl=new T.OrbitControls(cam,canvas),clock=new T.Clock();
  const pm=new T.PMREMGenerator(r);scene.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture;pm.dispose();
  const sun=new T.DirectionalLight(0xffffff,1.6);sun.position.set(3,6,4);scene.add(sun);
  const grid=new T.GridHelper(4,16,0x777777,0x999999);grid.material.transparent=true;grid.material.opacity=.45;scene.add(grid);
  ctl.enableDamping=true;ctl.autoRotateSpeed=2.5;
  let obj=null,mixer=null,clips=[],urls=[],raf=0,playing=true,size=0;
  const bg=dark=>{scene.background=new T.Color(dark?0x1a1a19:0xd8d8d4)};bg(false);

  function fitCanvas(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const k=w+'x'+h;if(k!==size){size=k;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}}
  function frame(){raf=requestAnimationFrame(frame);fitCanvas();const d=clock.getDelta();if(mixer&&playing)mixer.update(d);ctl.update();r.render(scene,cam)}
  function clear(){
    if(obj){scene.remove(obj);obj.traverse(o=>{o.geometry?.dispose();for(const m of[].concat(o.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}})}
    mixer?.stopAllAction();obj=mixer=null;clips=[];urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
  }
  function home(){fitCanvas();const d=2.2/Math.sin(cam.fov*Math.PI/360)/2*1.3*Math.max(1,1/cam.aspect)*1.05;cam.position.set(.6,.42,.8).normalize().multiplyScalar(d).add(ctl.target);ctl.update()}
  function show(o){ // scale to a 2-unit box standing on the grid
    o.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3()),m=Math.max(s.x,s.y,s.z);
    if(!isFinite(m)||m<=0)throw Error('This file has no visible 3D shape in it.');
    const g=new T.Group(),k=2/m,c=b.getCenter(new T.Vector3());g.add(o);g.scale.setScalar(k);g.position.set(-c.x*k,-b.min.y*k,-c.z*k);
    obj=g;scene.add(g);ctl.target.set(0,s.y*k/2,0);home();return s;
  }
  function stats(root,dim){
    let tris=0,verts=0;const mats=new Set(),tex=new Set();
    root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;if(!p)return;verts+=p.count;tris+=(o.geometry.index?o.geometry.index.count:p.count)/3;for(const m of[].concat(o.material||[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v.source)}});
    return{tris:Math.round(tris),verts,materials:mats.size,textures:tex.size,dim:[dim.x,dim.y,dim.z],clips:clips.map(c=>c.name||'Animation')};
  }

  // .gltf + .bin files become one GLB in memory
  async function toGlb(text,find){
    const j=JSON.parse(text),parts=[],off=[];let n=0;
    for(const b of j.buffers||[]){let a;
      if(/^data:/.test(b.uri||''))a=Uint8Array.from(atob(b.uri.split(',')[1]),c=>c.charCodeAt(0));
      else{const f=find(b.uri||'');if(!f)throw Error(`This .gltf also needs the file "${base(b.uri||'.bin')}". Select both files together.`);a=new Uint8Array(await f.blob.arrayBuffer())}
      off.push(n);parts.push([n,a]);n+=Math.ceil(a.length/4)*4}
    for(const v of j.bufferViews||[]){v.byteOffset=(v.byteOffset||0)+off[v.buffer];v.buffer=0;const x=v.extensions?.EXT_meshopt_compression;if(x){x.byteOffset=(x.byteOffset||0)+off[x.buffer];x.buffer=0}}
    if(n)j.buffers=[{byteLength:n}];
    const js=new TextEncoder().encode(JSON.stringify(j)),jl=Math.ceil(js.length/4)*4,out=new Uint8Array(20+jl+(n?8+n:0)),d=new DataView(out.buffer);
    out.fill(32,20,20+jl);out.set(js,20);[0x46546C67,2,out.length,jl,0x4E4F534A].forEach((v,i)=>d.setUint32(i*4,v,true));
    if(n){d.setUint32(20+jl,n,true);d.setUint32(24+jl,0x004E4942,true);for(const[o,a]of parts)out.set(a,28+jl+o)}
    return out.buffer;
  }

  async function openModel(files){
    clear();
    const main=files.find(f=>/\.(glb|gltf|fbx|obj)$/i.test(f.name)),ext=main.name.split('.').pop().toLowerCase(),missing=new Set();
    const find=n=>files.find(f=>base(f.name)===base(n)),man=new T.LoadingManager();
    man.setURLModifier(u=>{if(/^(blob|data):/.test(u))return u;const f=find(u);if(f){const x=URL.createObjectURL(f.blob);urls.push(x);return x}missing.add(base(u));return'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACwAAAAAAQABAAACAkQBADs='});
    man.addHandler(/\.tga$/i,new T.TextureLoader(man)); // TGA files are turned into PNG before they get here
    const idle=new Promise(ok=>{man.onLoad=ok;setTimeout(ok,8000)});let busy=false;man.onStart=()=>busy=true;
    let root;
    if(ext==='glb'||ext==='gltf'){
      const L=new T.GLTFLoader(man);L.setDRACOLoader(new T.DRACOLoader(man));L.setMeshoptDecoder(T.MeshoptDecoder);
      const buf=ext==='glb'?await main.blob.arrayBuffer():await toGlb(await main.blob.text(),find);
      const g=await new Promise((ok,no)=>{const keep=self.createImageBitmap;
        try{self.createImageBitmap=undefined;L.parse(buf,'',ok,no)}finally{self.createImageBitmap=keep}}); // load textures as images, not by fetch
      root=g.scene||g.scenes[0];clips=g.animations||[];
    }else if(ext==='fbx'){root=new T.FBXLoader(man).parse(await main.blob.arrayBuffer(),'');clips=root.animations||[]}
    else{
      const L=new T.OBJLoader(man),text=await main.blob.text(),want=text.match(/^mtllib\s+(.+)$/m)?.[1].trim(),mtl=(want&&find(want))||files.find(f=>/\.mtl$/i.test(f.name));
      if(mtl){const m=new T.MTLLoader(man).parse(await mtl.blob.text(),'');m.preload();L.setMaterials(m)}else if(want)missing.add(base(want));
      root=L.parse(text);
      const pics=files.filter(f=>/\.(png|jpe?g|webp|tga)$/i.test(f.name)),pic=pics.find(f=>/color|albedo|diff|base/i.test(f.name))||pics[0];
      if(!mtl&&pic){const t=new T.TextureLoader(man).load(pic.name);t.colorSpace=T.SRGBColorSpace;root.traverse(o=>{if(o.isMesh)o.material=new T.MeshStandardMaterial({map:t,roughness:.8})})}
    }
    root.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
    const std=new Map(); // FBX and OBJ bring older material types: convert them so the studio light works on them
    const conv=m=>{if(!m.isMeshPhongMaterial&&!m.isMeshLambertMaterial)return m;if(!std.has(m)){const n=new T.MeshStandardMaterial({name:m.name,roughness:.7});n.color.copy(m.color);n.emissive.copy(m.emissive);for(const k of['map','normalMap','bumpMap','alphaMap','emissiveMap','aoMap','emissiveIntensity','bumpScale','opacity','transparent','alphaTest','side','vertexColors'])n[k]=m[k];std.set(m,n)}return std.get(m)};
    root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(conv):conv(o.material)});
    // pose first, measure after: an animation can change the size the file starts with
    if(clips.length){mixer=new T.AnimationMixer(root);mixer.clipAction(clips[0]).play();mixer.update(0)}
    const dim=show(root);
    if(busy)await idle;
    grid.visible=true;r.render(scene,cam);
    return{...stats(root,dim),missing:[...missing]};
  }
  async function openTexture(url,shape,repeat){
    clear();const t=await new T.TextureLoader().loadAsync(url);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(shape==='sphere'?repeat*2:repeat,repeat);t.anisotropy=r.capabilities.getMaxAnisotropy();
    show(new T.Mesh(shape==='sphere'?new T.SphereGeometry(1,64,32):new T.BoxGeometry(2,2,2),new T.MeshStandardMaterial({map:t,roughness:.75,transparent:true,alphaTest:.02})));
  }
  return{openModel,openTexture,home,bg,
    start(){if(!raf){clock.getDelta();frame()}},stop(){cancelAnimationFrame(raf);raf=0;clear()},
    spin(v){ctl.autoRotate=v},play(v){playing=v},
    wire(v){obj?.traverse(o=>{for(const m of[].concat(o.material||[]))m.wireframe=v})},
    clip(i){mixer?.stopAllAction();mixer?.clipAction(clips[i]).reset().play()},
    shot(max,type){fitCanvas();r.render(scene,cam);const k=Math.min(1,max/Math.max(canvas.width,canvas.height)),c=document.createElement('canvas');c.width=Math.max(1,canvas.width*k);c.height=Math.max(1,canvas.height*k);c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);return c}};
};
// Turns a TGA blob into a PNG blob
window.tgaToPng=async blob=>{const t=new THREE3.TGALoader().parse(await blob.arrayBuffer()),c=document.createElement('canvas');c.width=t.width;c.height=t.height;
  const x=c.getContext('2d'),im=x.createImageData(t.width,t.height);im.data.set(t.data);x.putImageData(im,0,0);return new Promise(ok=>c.toBlob(ok,'image/png'))};
