const { app, BrowserWindow, Menu, shell } = require('electron');
const http = require('http');
const https = require('https');
const net = require('net');
const fs = require('fs');
const path = require('path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
};

const DIST_DIR = path.join(__dirname, 'app-dist');
const REMOTE_API_ORIGIN = process.env.ANATOMICA_REMOTE_API || 'https://web-beta-red-50.vercel.app';
const LOCAL_API_HOST = '127.0.0.1';
const LOCAL_API_PORT = Number(process.env.ANATOMICA_LOCAL_API_PORT || 4010);

function isLocalDockerApiReachable() {
  return new Promise((resolve) => {
    const sock = net.createConnection({ host: LOCAL_API_HOST, port: LOCAL_API_PORT });
    sock.setTimeout(220);
    sock.on('connect', () => {
      sock.destroy();
      resolve(true);
    });
    sock.on('timeout', () => {
      sock.destroy();
      resolve(false);
    });
    sock.on('error', () => {
      sock.destroy();
      resolve(false);
    });
  });
}

async function proxyApiRequest(req, res) {
  const useLocal = await isLocalDockerApiReachable();
  const targetOrigin = useLocal
    ? `http://${LOCAL_API_HOST}:${LOCAL_API_PORT}`
    : REMOTE_API_ORIGIN;

  const targetUrl = new URL(req.url, targetOrigin);
  const client = targetUrl.protocol === 'https:' ? https : http;

  const headers = { ...req.headers, host: targetUrl.host };
  delete headers.origin;
  delete headers.referer;

  const proxyReq = client.request(
    targetUrl,
    {
      method: req.method,
      headers,
      timeout: 4500,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  proxyReq.on('timeout', () => {
    proxyReq.destroy();
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Offline: server tidak terjangkau.' }));
    }
  });

  proxyReq.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Offline: server tidak terjangkau.' }));
    }
  });

  req.pipe(proxyReq, { end: true });
}

function startEmbeddedServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];

      // Proxy /api/* to local Docker API (if running) or remote online server, failing fast to 503 when offline
      if (reqUrl.startsWith('/api')) {
        void proxyApiRequest(req, res);
        return;
      }

      // Serve embedded static app files (HTML, JS, CSS, 3D skeleton.glb) 100% locally!
      const safeRel = path.normalize(reqUrl === '/' ? '/index.html' : reqUrl).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(DIST_DIR, safeRel);

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';

      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000',
      });
      fs.createReadStream(filePath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

let mainWindow = null;
let localServer = null;

async function createWindow() {
  const { server, port } = await startEmbeddedServer();
  localServer = server;

  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
  }

  mainWindow = new BrowserWindow({
    width: 1340,
    height: 840,
    minWidth: 960,
    minHeight: 620,
    title: 'Anatomica 3D — Atlas & Praktikum Anatomi',
    backgroundColor: '#071b22',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webgl: true,
    },
  });

  // Open external links (StatPearls, PubMed, TA2 PDFs) in system default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}/`);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  void createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on('window-all-closed', () => {
  if (localServer) {
    localServer.close();
    localServer = null;
  }
  if (process.platform !== 'darwin') app.quit();
});
