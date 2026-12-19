const { contextBridge, ipcRenderer } = require('electron');
const ask = async (what, ...a) => { const r = await ipcRenderer.invoke('service', what, a); if (r.error) throw r.error; return r.ok };
contextBridge.exposeInMainWorld('workplacePC', { status: () => ask('status'), connect: id => ask('connect', id), disconnect: id => ask('disconnect', id), call: (id, tool, args) => ask('call', id, tool, args), ai: a => ask('ai', a), file: a => ask('file', a), put: a => ask('put', a) });
