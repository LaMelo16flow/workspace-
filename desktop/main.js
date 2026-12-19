const { app, BrowserWindow, protocol, net, shell, session, ipcMain, safeStorage } = require('electron');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const root = path.join(__dirname, 'app');
const hosts = { anthropic:'https://api.anthropic.com', elevenlabs:'https://api.elevenlabs.io', tripo:'https://openapi.tripo3d.com' };
const keyFile=()=>path.join(app.getPath('userData'),'provider-keys.json');
function readKeys(){try{return JSON.parse(fs.readFileSync(keyFile(),'utf8'))}catch{return {}}}
function writeKeys(v){fs.mkdirSync(app.getPath('userData'),{recursive:true});fs.writeFileSync(keyFile(),JSON.stringify(v),{mode:0o600})}
function getKey(p){const v=readKeys()[p];if(!v)return '';if(!safeStorage.isEncryptionAvailable())throw new Error('OS secure storage is unavailable.');return safeStorage.decryptString(Buffer.from(v,'base64'))}
const valid=p=>Object.prototype.hasOwnProperty.call(hosts,p);
ipcMain.handle('keys:status',()=>Object.fromEntries(Object.keys(hosts).map(p=>[p,!!readKeys()[p]])));
ipcMain.handle('keys:save',(_,p,key)=>{if(!valid(p))throw new Error('Unknown provider.');if(typeof key!=='string'||key.length<8||key.length>500)throw new Error('Invalid API key.');if(!safeStorage.isEncryptionAvailable())throw new Error('Windows secure storage is unavailable.');const v=readKeys();v[p]=safeStorage.encryptString(key).toString('base64');writeKeys(v);return true});
ipcMain.handle('keys:remove',(_,p)=>{if(!valid(p))throw new Error('Unknown provider.');const v=readKeys();delete v[p];writeKeys(v);return true});
ipcMain.handle('provider:request',async(_,p,endpoint,options={})=>{
 if(!valid(p))throw new Error('Unknown provider.');
 if(typeof endpoint!=='string'||!endpoint.startsWith('/')||endpoint.startsWith('//')||endpoint.includes('..'))throw new Error('Invalid provider endpoint.');
 const key=getKey(p);if(!key)throw new Error('Add your '+p+' API key in Settings.');
 const headers={Accept:'application/json',...(options.headers||{})};
 if(p==='anthropic'){headers['x-api-key']=key;headers['anthropic-version']='2026-10-21';headers['content-type']='application/json'}
 if(p==='elevenlabs')headers['xi-api-key']=key;
 if(p==='tripo')headers.Authorization='Bearer '+key;
 const response=await net.fetch(hosts[p]+endpoint,{method:options.method||'GET',headers,body:options.body?JSON.stringify(options.body):undefined});
 if(options.responseType==='base64'){
  const bytes=Buffer.from(await response.arrayBuffer());
  return {ok:response.ok,status:response.status,data:bytes.toString('base64'),contentType:response.headers.get('content-type')||'application/octet-stream',error:!response.ok?bytes.toString('utf8').slice(0,1000)||'HTTP '+response.status:undefined};
 }
 const raw=await response.text();let data;try{data=JSON.parse(raw)}catch{data=raw.slice(0,3000)}
 return {ok:response.ok,status:response.status,data,error:!response.ok?(data?.error?.message||data?.message||data?.detail||'HTTP '+response.status):undefined};
});


async function tripoJson(key, endpoint, method='GET', body) {
  const r=await fetch('https://openapi.tripo3d.ai/v3'+endpoint,{
    method,headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)
  });
  const raw=await r.text();let j;try{j=JSON.parse(raw)}catch{throw Error('Tripo returned an unreadable response ('+r.status+').')}
  if(!r.ok||j.code!==undefined&&j.code!==0)throw Error(j.message||j.error?.message||j.data?.message||'Tripo request failed ('+r.status+').');
  return j.data||j;
}
async function tripoPoll(key,taskId,onProgress){
  for(let i=0;i<300;i++){
    const d=await tripoJson(key,'/tasks/'+encodeURIComponent(taskId));
    const pct=Number(d.progress??d.percentage??d.progress_percentage);if(Number.isFinite(pct))onProgress?.(pct);
    if(d.status==='success'){onProgress?.(100);return d;}
    if(['failed','cancelled','banned','expired'].includes(d.status))throw Error('Tripo task '+d.status+': '+(d.message||d.error?.message||'No further details.'));
    await new Promise(r=>setTimeout(r,2000));
  }
  throw Error('Tripo task polling timed out after 10 minutes.');
}
async function tripoDownload(url){
  let u;try{u=new URL(url)}catch{throw Error('Tripo did not return a valid model URL.')}
  const allowed=h=>h==='tripo3d.ai'||h.endsWith('.tripo3d.ai')||h==='tripo3d.com'||h.endsWith('.tripo3d.com')||h==='tripo-data.s3.us-west-2.amazonaws.com';
  if(u.protocol!=='https:'||!allowed(u.hostname)||u.username||u.password)throw Error('Tripo returned an unexpected download host.');
  const r=await fetch(u,{signal:AbortSignal.timeout(120000)});
  if(!r.ok)throw Error('Could not download the animated model ('+r.status+').');
  const bytes=Buffer.from(await r.arrayBuffer());
  if(!bytes.length||bytes.length>100*1024*1024)throw Error('The animated model is empty or exceeds the 100 MB app limit.');
  if(bytes.subarray(0,4).toString()!=='glTF')throw Error('Tripo did not return a binary GLB model.');
  return bytes.toString('base64');
}
ipcMain.handle('tripo:character',async(event,payload={})=>{
  const report=(stage,progress,message)=>event.sender.send('tripo:progress',{id:String(payload.id||''),stage,progress,message});
  report('upload',3,'Uploading reference image to Tripo…');
  const key=getKey('tripo');if(!key)throw Error('Add your Tripo API key in AI Settings first.');
  const image=String(payload.image||'');
  if(!image||image.length>28*1024*1024)throw Error('Choose a JPEG or PNG image under 20 MB.');
  const bytes=Buffer.from(image,'base64');
  if(!bytes.length||bytes.length>20*1024*1024)throw Error('Choose an image under Tripo’s 20 MB upload limit.');
  const mime=payload.mime==='image/png'?'image/png':'image/jpeg';
  if(mime==='image/png'?(bytes[0]!==0x89||bytes[1]!==0x50):(bytes[0]!==0xff||bytes[1]!==0xd8))throw Error('The selected image is not a valid JPEG or PNG.');
  const form=new FormData();form.set('file',new Blob([bytes],{type:mime}),mime==='image/png'?'character.png':'character.jpg');
  const upload=await fetch('https://openapi.tripo3d.ai/v3/files',{method:'POST',headers:{Authorization:'Bearer '+key},body:form,signal:AbortSignal.timeout(60000)});
  const uploadRaw=await upload.text();let uploaded;try{uploaded=JSON.parse(uploadRaw)}catch{throw Error('Tripo file upload returned an unreadable response.')}
  if(!upload.ok||uploaded.code!==0||!uploaded.data?.file_token)throw Error(uploaded.message||uploaded.data?.message||'Tripo image upload failed.');
  const input=uploaded.data.file_token;report('model',10,'Generating the 3D character…');
  const generated=await tripoJson(key,'/generation/image-to-model','POST',{input,model:'P2-20260801',face_limit:5000,texture:true});
  if(!generated.task_id)throw Error('Tripo did not return a model-generation task ID.');
  await tripoPoll(key,generated.task_id,p=>report('model',10+Math.round(p*.35),'Generating the 3D character… '+Math.round(p)+'%'));
  report('rig-check',48,'Checking whether the character can be rigged…');
  const checkStart=await tripoJson(key,'/animations/rig-check','POST',{input:generated.task_id});
  if(!checkStart.task_id)throw Error('Tripo did not return a rig-check task ID.');
  const check=(await tripoPoll(key,checkStart.task_id,p=>report('rig-check',48+Math.round(p*.07),'Checking character rig…'))).output||{};
  if(!check.riggable)throw Error('Tripo says this model cannot be rigged. Try a clear, front-facing character image.');
  if(check.rig_type!=='biped')throw Error('This workflow requires a biped character; Tripo detected '+String(check.rig_type||'an unknown rig type')+'.');
  report('rig',56,'Building the Mixamo-compatible skeleton…');
  const rigStart=await tripoJson(key,'/animations/rig','POST',{input:generated.task_id,model:'v3.0-20260909',rig_type:'biped',spec:'mixamo'});
  if(!rigStart.task_id)throw Error('Tripo did not return a rig task ID.');
  await tripoPoll(key,rigStart.task_id,p=>report('rig',56+Math.round(p*.17),'Rigging character… '+Math.round(p)+'%'));
  report('animation',74,'Applying the walk animation…');
  const animStart=await tripoJson(key,'/animations/retarget','POST',{input:rigStart.task_id,animation:'preset:walk'});
  if(!animStart.task_id)throw Error('Tripo did not return an animation task ID.');
  const animated=await tripoPoll(key,animStart.task_id,p=>report('animation',74+Math.round(p*.18),'Retargeting walk animation… '+Math.round(p)+'%'));
  const modelUrl=animated.output?.model_url;
  if(!modelUrl)throw Error('Tripo completed the animation but returned no model download URL.');
  report('download',94,'Saving the animated model into this project…');
  const data=await tripoDownload(modelUrl);report('complete',100,'Character ready in project Assets.');
  return {name:String(payload.name||'Animated character').slice(0,120),animation:'walk',rig:'biped',spec:'mixamo',data};
});

// A fixed address of its own keeps saved data in the same place after every update.
protocol.registerSchemesAsPrivileged([{ scheme: 'workplace', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win;
  const web = u => { if (/^https:\/\//.test(u)) shell.openExternal(u) };
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    protocol.handle('workplace', req => {
      const u = new URL(req.url), file = path.normalize(path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
      if (u.host !== 'app' || !file.startsWith(root + path.sep)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(file).href);
    });
    session.defaultSession.setPermissionRequestHandler((_, what, done) => done(what === 'clipboard-sanitized-write' || what === 'fullscreen'));
    win = new BrowserWindow({ width: 1200, height: 800, minWidth: 380, minHeight: 520, autoHideMenuBar: true, backgroundColor: '#ffffff', webPreferences: { preload:path.join(__dirname,'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false } });
    win.webContents.setWindowOpenHandler(({ url }) => { web(url); return { action: 'deny' } });
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('workplace://app/')) { e.preventDefault(); web(url) } });
    win.loadURL('workplace://app/');
  });
}
