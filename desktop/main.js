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
