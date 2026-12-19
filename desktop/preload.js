const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('workplaceAI', Object.freeze({
  desktop: true,
  status: () => ipcRenderer.invoke('keys:status'),
  saveKey: (provider, key) => ipcRenderer.invoke('keys:save', provider, key),
  removeKey: provider => ipcRenderer.invoke('keys:remove', provider),
  request: (provider, path, options = {}) => ipcRenderer.invoke('provider:request', provider, path, options),
  tripoCharacter: payload => ipcRenderer.invoke('tripo:character', payload),
  onTripoProgress: callback => { const listener=(_,progress)=>callback(progress); ipcRenderer.on('tripo:progress',listener); return () => ipcRenderer.removeListener('tripo:progress',listener) }
}));
