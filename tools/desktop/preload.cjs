const { contextBridge, ipcRenderer } = require('electron');

if (location.protocol === 'coastal:' && location.hostname === 'game') {
  const srv = (cmd, port) => ipcRenderer.invoke('ccss-server', cmd, port);
  contextBridge.exposeInMainWorld('CoastalDesktop', {
    exitGame: () => window.close(),
    /* v5 r31: servidor online próprio (aba SERVIDOR da tela ONLINE) */
    server: { start: port => srv('start', port), stop: () => srv('stop'), status: () => srv('status') }
  });
}
