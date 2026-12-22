/**
 * Preload — jembatan aman antara renderer dan main process.
 * Renderer TIDAK mendapat akses Node / Electron langsung.
 * Yang diekspos hanya API yang dibutuhkan, lewat contextBridge.
 * v1.1: tambah API tab (activateTab / closeTab / navigate / goForward)
 * dan event viewer:tab-updated (URL & judul tab berubah).
 */
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('istana', {
  loadStore: () => ipcRenderer.invoke('store:load'),
  /* v1.5.26: Sinkronisasi + Pengelola Sandi (brankas terenkripsi). */
  syncStatus: () => ipcRenderer.invoke('sync:status'),
  syncCreateVault: (payload) => ipcRenderer.invoke('sync:create-vault', payload),
  syncUnlock: (payload) => ipcRenderer.invoke('sync:unlock', payload),
  syncStartFreshVault: () => ipcRenderer.invoke('sync:start-fresh-vault'),
  syncLock: () => ipcRenderer.invoke('sync:lock'),
  syncSaveEntry: (payload) => ipcRenderer.invoke('sync:save-entry', payload),
  syncDeleteEntry: (payload) => ipcRenderer.invoke('sync:delete-entry', payload),
  syncReveal: (payload) => ipcRenderer.invoke('sync:reveal', payload),
  syncPickFolder: () => ipcRenderer.invoke('sync:pick-folder'),
  syncSetConfig: (payload) => ipcRenderer.invoke('sync:set-config', payload),
  syncNow: () => ipcRenderer.invoke('sync:now'),
  syncRestore: (payload) => ipcRenderer.invoke('sync:restore', payload),
  syncImportChrome: (payload) => ipcRenderer.invoke('sync:import-chrome', payload),
  syncExportEncrypted: () => ipcRenderer.invoke('sync:export-encrypted'),
  syncAutofill: (payload) => ipcRenderer.invoke('sync:autofill', payload),
  syncOfferAnswer: (payload) => ipcRenderer.invoke('sync:offer-answer', payload),
  syncRecoverySetup: (payload) => ipcRenderer.invoke('sync:recovery-setup', payload),
  syncRecoverySend: () => ipcRenderer.invoke('sync:recovery-send'),
  syncRecoveryVerify: (payload) => ipcRenderer.invoke('sync:recovery-verify', payload),
  syncSavePending: (payload) => ipcRenderer.invoke('sync:save-pending', payload),
  onSyncOffer: (callback) => { ipcRenderer.on('sync:offer-save', (_event, data) => callback(data)); },
  saveStore: (data) => ipcRenderer.invoke('store:save', data),
  appInfo: () => ipcRenderer.invoke('app:info'),
  openViewer: (payload) => ipcRenderer.invoke('viewer:open', payload),
  activateTab: (tabId) => ipcRenderer.invoke('viewer:activate-tab', tabId),
  closeTab: (tabId) => ipcRenderer.invoke('viewer:close-tab', tabId),
  navigateViewer: (payload) => ipcRenderer.invoke('viewer:navigate', payload),
  goForwardViewer: (payload) => ipcRenderer.invoke('viewer:go-forward', payload),
  setBounds: (top) => ipcRenderer.invoke('viewer:set-bounds', top),
  closeViewer: () => ipcRenderer.invoke('viewer:close'),
  refreshViewer: (payload) => ipcRenderer.invoke('viewer:refresh', payload),
  backViewer: (payload) => ipcRenderer.invoke('viewer:back', payload),
  openBrowserTab: (payload) => ipcRenderer.invoke('viewer:open-browser-tab', payload),
  setProxy: (payload) => ipcRenderer.invoke('viewer:set-proxy', payload),
  setZoomFactor: (payload) => ipcRenderer.invoke('viewer:set-zoom', payload),
  /* v1.1.37: zoom jendela utama (UI menu) lewat setZoomFactor di
   * main — menggantikan CSS zoom #homeView. */
  setWindowZoom: (payload) => ipcRenderer.invoke('window:set-zoom', payload),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximize: () => ipcRenderer.invoke('window:maximize-toggle'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  findFreeProxy: (payload) => ipcRenderer.invoke('free-proxy:find', payload),
  findFreeProxyPool: (payload) => ipcRenderer.invoke('free-proxy:pool', payload),
  warmFreeProxyCache: (payload) => ipcRenderer.invoke('free-proxy:warm', payload),
  testFreeProxy: (payload) => ipcRenderer.invoke('free-proxy:test', payload),
  listFreeProxies: (payload) => ipcRenderer.invoke('free-proxy:list', payload),
  checkFreeProxyAvailability: (payload) => ipcRenderer.invoke('free-proxy:availability', payload),
  onAvailabilityProgress: (callback) => {
    ipcRenderer.on('free-proxy:availability-progress', (_event, data) => callback(data));
  },
  verifyVpnExit: (payload) => ipcRenderer.invoke('vpn:verify-exit', payload),
  /* v1.5.27: Urban extension per profil Chrome. */
  urbanStatus: (payload) => ipcRenderer.invoke('urban:status', payload),
  urbanOpen: (payload) => ipcRenderer.invoke('urban:open', payload),
  urbanPrepare: (payload) => ipcRenderer.invoke('urban:prepare', payload),
  urbanDelete: (payload) => ipcRenderer.invoke('urban:delete', payload),
  /* v1.5.31: Urban desktop auto-start + buka semua profil. */
  urbanDesktopStatus: () => ipcRenderer.invoke('urban:desktop-status'),
  urbanDesktopLaunch: () => ipcRenderer.invoke('urban:desktop-launch'),
  urbanOpenAll: (payload) => ipcRenderer.invoke('urban:open-all', payload),
  ensureVpnTunnel: () => ipcRenderer.invoke('vpn-tunnel:ensure'),
  vpnTunnelStatus: () => ipcRenderer.invoke('vpn-tunnel:status'),
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', { url }),
  /* v1.1.28: layar Providers — tes keterjangkauan, tes endpoint
   * kompatibel, dan Shutdown. */
  pingProvider: (url) => ipcRenderer.invoke('providers:ping', { url }),
  testCompatible: (payload) => ipcRenderer.invoke('providers:test-compatible', payload),
  quitApp: () => ipcRenderer.invoke('app:quit'),
  onMaximizeChanged: (callback) => {
    ipcRenderer.on('window:maximize-changed', (_event, data) => callback(data));
  },
  logoutViewer: (payload) => ipcRenderer.invoke('viewer:logout', payload),
  /* v1.3.5: perbaiki halaman akun ini + event halaman error. */
  repairPage: (payload) => ipcRenderer.invoke('viewer:repair-page', payload),
  onPageError: (callback) => {
    ipcRenderer.on('viewer:page-error', (_event, data) => callback(data));
  },
  confirm: (message) => ipcRenderer.invoke('viewer:confirm', message),
  onTabUpdated: (callback) => {
    ipcRenderer.on('viewer:tab-updated', (_event, data) => callback(data));
  },
  /* v1.5.36: indikator loading tab (bar tipis) dari main. */
  onTabLoading: (callback) => {
    ipcRenderer.on('viewer:tab-loading', (_event, data) => callback(data));
  },
  /* v1.1.29: tab baru yang dibuat dari main process (tautan ke situs
   * luar dari tab akun) — renderer menambahkannya ke tab strip. */
  onTabOpened: (callback) => {
    ipcRenderer.on('viewer:tab-opened', (_event, data) => callback(data));
  },
  /* v1.1.27: zoom diubah dari dalam akun (Ctrl+gulir / Ctrl +/- di
   * viewer preload) — main memberitahu renderer supaya zoomLevel +
   * label pill ikut berubah. */
  onZoomFromView: (callback) => {
    ipcRenderer.on('viewer:zoom-from-view', (_event, data) => callback(data));
  },
  /* v1.1.32: Tab Tidur — tidur manual + status tidur dari main. */
  sleepTab: (tabId) => ipcRenderer.invoke('viewer:sleep-tab', tabId),
  sleepBackgroundTabs: () => ipcRenderer.invoke('viewer:sleep-background'),
  onTabSleepState: (callback) => {
    ipcRenderer.on('viewer:tab-sleep-state', (_event, data) => callback(data));
  },
  /* v1.1.45: Ctrl+T/Ctrl+W dari dalam halaman akun. */
  onTabShortcut: (callback) => {
    ipcRenderer.on('viewer:tab-shortcut', (_event, data) => callback(data));
  },
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateStatus: (callback) => {
    ipcRenderer.on('update:status', (_event, data) => callback(data));
  },
  /* v1.1.35: Router AI lokal — status/token/tes/kunci/pemakaian.
   * Token HANYA dikembalikan lewat routerToken() saat UI Endpoint
   * memintanya untuk ditampilkan/disalin; routerStatus() tidak
   * pernah membawa token atau API key. */
  routerStatus: () => ipcRenderer.invoke('router:getStatus'),
  routerToken: () => ipcRenderer.invoke('router:getToken'),
  routerRegenerateToken: () => ipcRenderer.invoke('router:regenerateToken'),
  routerSetEnabled: (payload) => ipcRenderer.invoke('router:setEnabled', payload),
  routerTestProvider: (payload) => ipcRenderer.invoke('router:testProvider', payload),
  routerSaveProviderKey: (payload) => ipcRenderer.invoke('router:saveProviderKey', payload),
  routerSetProviderEnabled: (payload) => ipcRenderer.invoke('router:setProviderEnabled', payload),
  routerUsage: () => ipcRenderer.invoke('router:getUsage'),
  onRouterStatus: (callback) => {
    ipcRenderer.on('router:status', (_event, data) => callback(data));
  },
  /* v1.1.39: Group Room + bridge + CLI Tools. Token bridge hanya
   * lewat bridgeToken() saat user meminta tampil. */
  groupSendToAccount: (payload) => ipcRenderer.invoke('group:send-to-account', payload),
  groupHarvestAccount: (payload) => ipcRenderer.invoke('group:harvest-account', payload),
  groupCancel: (runId) => ipcRenderer.invoke('group:cancel', runId),
  groupReleaseTabs: (list) => ipcRenderer.invoke('group:release-tabs', list),
  groupPrewarmTabs: (list) => ipcRenderer.invoke('group:prewarm-tabs', list),
  groupCheckReadiness: (list) => ipcRenderer.invoke('group:check-readiness', list),
  /* v1.1.58: Menu Perintah universal — baca halaman akun (email/medsos/marketplace). */
  commandReadAccount: (payload) => ipcRenderer.invoke('command:read-account', payload),
  /* v1.1.66: Email Terpadu — cek kotak masuk semua akun email. */
  emailCheckAccounts: (list) => ipcRenderer.invoke('email:check-accounts', list),
  bridgeStatus: () => ipcRenderer.invoke('bridge:status'),
  bridgeToken: () => ipcRenderer.invoke('bridge:token'),
  bridgeRegenerateToken: () => ipcRenderer.invoke('bridge:regenerate-token'),
  onBridgeInstruction: (callback) => { ipcRenderer.on('group:bridge-instruction', (_event, data) => callback(data)); },
  cliDetect: () => ipcRenderer.invoke('cli:detect'),
  cliPickFolder: () => ipcRenderer.invoke('cli:pick-folder'),
  cliInstall: (payload) => ipcRenderer.invoke('cli:install', payload),
  cliRun: (payload) => ipcRenderer.invoke('cli:run', payload),
  cliRunPrompt: (payload) => ipcRenderer.invoke('cli:run-prompt', payload),
  /* v1.1.41: Video & Media — kirim prompt render ke akun, amati
   * status dari DOM, Media Vault (pilih/buka/cek file), dan event
   * unduhan tab akun yang masuk folder Media Vault aplikasi. */
  mediaSendRender: (payload) => ipcRenderer.invoke('media:send-render', payload),
  mediaProbeAccount: (payload) => ipcRenderer.invoke('media:probe-account', payload),
  mediaPickFiles: () => ipcRenderer.invoke('media:pick-files'),
  mediaCheckFiles: (payload) => ipcRenderer.invoke('media:check-files', payload),
  mediaOpenPath: (payload) => ipcRenderer.invoke('media:open-path', payload),
  mediaShowInFolder: (payload) => ipcRenderer.invoke('media:show-in-folder', payload),
  mediaVaultDir: () => ipcRenderer.invoke('media:vault-dir'),
  onDownloadProgress: (callback) => { ipcRenderer.on('media:download-progress', (_event, data) => callback(data)); },
  onDownloadDone: (callback) => { ipcRenderer.on('media:download-done', (_event, data) => callback(data)); },
});
