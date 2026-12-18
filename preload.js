const { contextBridge, ipcRenderer, webUtils } = require('electron');

const on = channel => cb => ipcRenderer.on(channel, (_e, d) => cb(d));

contextBridge.exposeInMainWorld('api', {
  openFileDialog:   ()                        => ipcRenderer.invoke('open-file-dialog'),
  openFolderDialog: ()                        => ipcRenderer.invoke('open-folder-dialog'),
  readFile:         (p)                       => ipcRenderer.invoke('read-file', p),
  writeFile:        (p, content, encoding)    => ipcRenderer.invoke('write-file', { filePath: p, content, encoding }),
  saveDialog:       (defaultPath)             => ipcRenderer.invoke('save-dialog', defaultPath),
  readDir:          (p)                       => ipcRenderer.invoke('read-dir', p),
  listFiles:        (root)                    => ipcRenderer.invoke('list-files', root),
  findInFiles:      (opts)                    => ipcRenderer.invoke('find-in-files', opts),

  newFile:          (p)                       => ipcRenderer.invoke('fs-new-file', p),
  newFolder:        (p)                       => ipcRenderer.invoke('fs-new-folder', p),
  rename:           (from, to)                => ipcRenderer.invoke('fs-rename', { from, to }),
  trash:            (p)                       => ipcRenderer.invoke('fs-trash', p),
  exists:           (p)                       => ipcRenderer.invoke('fs-exists', p),
  reveal:           (p)                       => ipcRenderer.send('reveal', p),
  openInBrowser:    (p)                       => ipcRenderer.send('open-in-browser', p),

  watchFile:        (p)                       => ipcRenderer.send('watch-file', p),
  unwatchFile:      (p)                       => ipcRenderer.send('unwatch-file', p),
  watchFolder:      (p)                       => ipcRenderer.send('watch-folder', p),

  loadSession:      ()                        => ipcRenderer.invoke('session-load'),
  saveSession:      (s)                       => ipcRenderer.invoke('session-save', s),
  loadSettings:     ()                        => ipcRenderer.invoke('settings-load'),
  startupFiles:     ()                        => ipcRenderer.invoke('startup-files'),

  // Electron 32+ no longer exposes File.path on dropped files.
  pathForFile:      (file)                    => webUtils.getPathForFile(file),

  onOpenPaths:      on('open-paths'),
  onFileChanged:    on('file-changed'),
  onFolderChanged:  on('folder-changed'),
  onBeforeClose:    on('before-close'),
  onWinState:       on('win-state'),
  onWinBlur:        on('win-blur'),

  winMinimize:   () => ipcRenderer.send('win-minimize'),
  winMaximize:   () => ipcRenderer.send('win-maximize'),
  winClose:      () => ipcRenderer.send('win-close'),
  winFullscreen: (on) => ipcRenderer.send('win-fullscreen', on),
  closeAck:      () => ipcRenderer.send('close-ack'),
  closeReady:    () => ipcRenderer.send('close-ready'),
});
