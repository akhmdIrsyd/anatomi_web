const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('anatomicaDesktop', {
  isDesktop: true,
  platform: process.platform,
});
