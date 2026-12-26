/* v1.5.56 ENTENG: menu yang belum dipakai benar-benar tidur.
 * Script fitur di bawah TIDAK dimuat di awal (bukan display:none):
 * file-nya baru diambil + dieksekusi saat menunya diklik pertama
 * kali. Dashboard + akun aktif saja yang hidup di awal. Sesudah
 * dimuat sekali script tetap di memori (tidak bisa di-unload
 * dengan aman), tetapi DOM halamannya dibuang saat ditinggal
 * (sleepHomePage di renderer.js) sehingga video/foto/timer
 * halaman itu berhenti dan memorinya bebas. */
(function () {
  'use strict';
  /* Data kecil yang dibutuhkan dashboard sebelum agents.js dimuat:
   * label tombol kartu AI Agent + tombol robot Providers. Isi
   * persis sama dengan awal agents.js; agents.js menimpanya dengan
   * nilai yang sama saat dimuat. */
  window.AGENT_IDS = ['n8n', 'claude-code', 'codex', 'gemini-cli', 'antigravity', 'manus', 'openclaw', 'hermes-agent', 'devin', 'cursor-agent', 'windsurf', 'replit-agent', 'crewai', 'autogen', 'langgraph', 'browser-use', 'openhands', 'aider', 'cline', 'autogpt', 'open-interpreter'];
  window.AGENT_PRESET_IDS = {
    'Claude Code': 'claude-code', 'OpenAI Codex': 'codex', 'Gemini CLI': 'gemini-cli',
    Antigravity: 'antigravity', 'Cursor IDE': 'cursor-agent', Cline: 'cline',
    Devin: 'devin', Windsurf: 'windsurf', 'Replit Agent': 'replit-agent',
  };

  var FEATURE_SCRIPTS = {
    agents: ['agents.js'],
    sync: ['sync.js'],
    group: ['agents.js', 'group.js', 'command.js'],
    media: ['media.js', 'command.js', 'group.js'],
    work: ['work.js', 'group.js', 'media.js', 'command.js'],
    'main-menu': ['main-menu.js', 'work.js', 'media.js'],
    command: ['agents.js', 'command.js', 'group.js'],
    controller: ['agents.js', 'voice-index.js', 'controller-video.js', 'controller.js', 'command.js', 'group.js', 'email.js'],
    email: ['email.js'],
  };
  /* Halaman sidebar -> fitur yang harus hidup sebelum render-nya. */
  var PAGE_FEATURE = {
    pengendali: 'controller', group: 'group', agents: 'agents', agent: 'command',
    render: 'media', studio: 'media', vault: 'media', tracker: 'media',
    search: 'main-menu', favorites: 'main-menu', notifications: 'main-menu',
    prompts: 'work', catatan: 'work', tugas: 'work', riwayat: 'work',
    ringkasan: 'work', terjemahan: 'work', riset: 'work',
    sinkronisasi: 'sync', email: 'email',
    providers: 'command', 'tanpa-biaya': 'command', berbayar: 'command',
  };
  var loaded = {};   /* src -> true sesudah dieksekusi */
  var loading = {};  /* src -> Promise */
  var inited = {};   /* fitur -> init latar sudah dijalankan */

  function loadScript(src) {
    if (loaded[src]) return Promise.resolve();
    if (loading[src]) return loading[src];
    loading[src] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { loaded[src] = true; resolve(); };
      s.onerror = function () { delete loading[src]; reject(new Error('Gagal memuat ' + src)); };
      document.body.appendChild(s);
    });
    return loading[src];
  }
  function initFeature(name) {
    if (inited[name]) return;
    inited[name] = true;
    try {
      if (name === 'command' && typeof commandInit === 'function') commandInit();
      if (name === 'email' && typeof emailInit === 'function') emailInit();
      if (name === 'main-menu' && typeof updateNotifBadge === 'function') updateNotifBadge();
      if (name === 'work' && typeof checkTugasNotifications === 'function') checkTugasNotifications();
    } catch (e) { /* init fitur gagal tidak boleh menjatuhkan dashboard */ }
  }
  function ensureFeature(name) {
    var list = FEATURE_SCRIPTS[name] || [];
    var chain = Promise.resolve();
    list.forEach(function (src) { chain = chain.then(function () { return loadScript(src); }); });
    return chain.then(function () { initFeature(name); });
  }
  window.ensureFeature = ensureFeature;
  window.lazyPageFeature = function (page) { return PAGE_FEATURE[page] || null; };
  window.lazyFeatureLoaded = function (name) {
    return (FEATURE_SCRIPTS[name] || []).every(function (src) { return loaded[src]; });
  };

  /* Event latar yang datang sebelum fiturnya dimuat diantrekan,
   * lalu diputar ulang ke handler aslinya sesudah script hidup —
   * tawaran Simpan login, instruksi bridge, dan panel unduhan
   * tidak hilang hanya karena menunya sedang tidur. Sesudah
   * fitur hidup, listener aslinya yang bekerja dan antrean ini
   * diam (cek loaded di tiap handler). */
  function queueEvent(feature, replayName, data) {
    ensureFeature(feature).then(function () {
      var fn = window[replayName];
      if (typeof fn === 'function') fn(data);
    }).catch(function () { /* jujur diam: dashboard tetap jalan */ });
  }
  if (window.istana && window.istana.onSyncOffer) {
    window.istana.onSyncOffer(function (data) {
      if (!loaded['sync.js']) queueEvent('sync', '__akunhubSyncOffer', data);
    });
  }
  if (window.istana && window.istana.onBridgeInstruction) {
    window.istana.onBridgeInstruction(function (data) {
      if (!loaded['group.js']) queueEvent('group', '__akunhubBridge', data);
    });
  }
  if (window.istana && window.istana.onDownloadProgress) {
    window.istana.onDownloadProgress(function (data) {
      if (!loaded['media.js']) queueEvent('media', '__akunhubDownloadProgress', data);
    });
  }
  if (window.istana && window.istana.onDownloadDone) {
    window.istana.onDownloadDone(function (data) {
      if (!loaded['media.js']) queueEvent('media', '__akunhubDownloadDone', data);
    });
  }

  /* Tombol yang handler-nya tinggal di script tidur: klik pertama
   * memuat fiturnya, lalu klik yang sama diputar ulang supaya
   * handler aslinya yang menjalankan (tampilan tidak berubah). */
  document.addEventListener('click', function (e) {
    var keyBtn = e.target.closest && e.target.closest('#autofillBtn, #fSaveLoginBtn');
    if (keyBtn && !loaded['sync.js']) {
      e.preventDefault(); e.stopImmediatePropagation();
      ensureFeature('sync').then(function () { keyBtn.click(); }).catch(function () {});
      return;
    }
    var cmdBtn = e.target.closest && e.target.closest('[data-cmd-open]');
    if (cmdBtn && !loaded['command.js']) {
      e.preventDefault(); e.stopImmediatePropagation();
      ensureFeature('command').then(function () { cmdBtn.click(); }).catch(function () {});
    }
  }, true);
})();
