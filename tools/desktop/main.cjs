const { app, BrowserWindow, ipcMain, net, protocol } = require('electron');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const home = 'coastal://game/index.html';
const root = path.join(__dirname, 'game');
protocol.registerSchemesAsPrivileged([{
  scheme: 'coastal',
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
}]);

/* v5 r31: servidor online próprio (server.cjs, mesma API do online/api.php). Liga e desliga pela aba SERVIDOR da tela ONLINE.
   Banco em ~/.ccss (CCSS_DATA muda). Serve também o jogo para quem estiver na mesma rede (http://IP:PORTA/). */
let localServer = null;
const serverStatus = () => localServer
  ? { on: true, port: localServer.port, ips: require('./server.cjs').lanIps(), data: localServer.dataDir, admin: localServer.adminPass }
  : { on: false };
ipcMain.handle('ccss-server', async (event, cmd, port) => {
  if (!event.senderFrame || !String(event.senderFrame.url).startsWith('coastal://game/')) return { on: false, err: 'origem' };
  if (cmd === 'start' && !localServer) {
    try {
      localServer = await require('./server.cjs').startServer({ port, root, data: process.env.CCSS_DATA || path.join(os.homedir(), '.ccss') });
    } catch (e) { return { on: false, err: String(e && e.code || e) }; }
  }
  if (cmd === 'stop' && localServer) { const s = localServer; localServer = null; await s.stop(); }
  return serverStatus();
});
app.on('before-quit', () => { if (localServer) localServer.stop(); });

app.whenReady().then(async () => {
  protocol.handle('coastal', request => {
    const url = new URL(request.url);
    const relative = decodeURIComponent(url.pathname).slice(1);
    const file = path.resolve(root, relative);
    if (url.host !== 'game' || !file.startsWith(root + path.sep)) {
      return new Response(null, { status: 404 });
    }
    return net.fetch(pathToFileURL(file).href, { headers: request.headers });
  });
  const window = new BrowserWindow({
    title: 'Coastal Chaos: Sunset Shores',
    fullscreen: true,
    backgroundColor: '#100e1c',
    icon: path.join(root, 'appicons/icon-512.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false,
      allowRunningInsecureContent: true /* v5 r31: servidor http por IP (LAN, ad-hoc) */ }
  });
  window.removeMenu();
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event, target) => {
    if (!target.startsWith('coastal://game/')) event.preventDefault();
  });
  await window.loadURL(home);
});
app.on('window-all-closed', () => app.quit());
