const { app, BrowserWindow, protocol, net, shell, session } = require('electron');
const path = require('path'), { pathToFileURL } = require('url');
const root = path.join(__dirname, 'app');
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
    win = new BrowserWindow({ width: 1200, height: 800, minWidth: 380, minHeight: 520, autoHideMenuBar: true, backgroundColor: '#ffffff', webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
    win.webContents.setWindowOpenHandler(({ url }) => { web(url); return { action: 'deny' } });
    win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('workplace://app/')) { e.preventDefault(); web(url) } });
    win.loadURL('workplace://app/');
  });
}
