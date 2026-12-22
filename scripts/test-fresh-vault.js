/* Uji fungsional v1.5.47: mulai brankas baru saat brankas lama
 * terkunci lupa kata sandi utama.
 * Fungsi ASLI diekstrak dari main.js (bukan salinan tangan) dan
 * dijalankan di vm dengan stub Electron (safeStorage/app) +
 * folder userData sementara. sync-vault.js asli dipakai apa adanya.
 * Jalankan: node scripts/test-fresh-vault.js */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const mainSrc = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const syncVault = require(path.join(root, 'sync-vault.js'));

/* Ekstrak satu function declaration utuh dari main.js (brace match). */
function extractFn(name) {
  const start = mainSrc.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('fungsi tidak ketemu di main.js: ' + name);
  let i = mainSrc.indexOf('{', start);
  let depth = 0;
  for (; i < mainSrc.length; i += 1) {
    const c = mainSrc[i];
    if (c === '{') depth += 1;
    else if (c === '}') { depth -= 1; if (depth === 0) return mainSrc.slice(start, i + 1); }
  }
  throw new Error('brace tidak seimbang: ' + name);
}

let failures = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK   ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''));
  if (!ok) failures += 1;
}
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

/* Satu "PC" simulasi: folder userData sendiri + safeStorage stub
 * yang bisa dimatikan / dibuat gagal dekripsi di tengah jalan. */
function makePc(opts) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'akunhub-fresh-'));
  const o = Object.assign({ encryptionAvailable: true, failDecryptFromCall: 0 }, opts || {});
  let decryptCalls = 0;
  const safeStorage = {
    isEncryptionAvailable: () => o.encryptionAvailable,
    encryptString: (s) => Buffer.from('dpapi-stub:' + Buffer.from(String(s), 'utf8').toString('base64'), 'utf8'),
    decryptString: (buf) => {
      decryptCalls += 1;
      if (o.failDecryptFromCall && decryptCalls >= o.failDecryptFromCall) {
        throw new Error('DPAPI stub gagal dekripsi');
      }
      const s = Buffer.from(buf).toString('utf8');
      if (!s.startsWith('dpapi-stub:')) throw new Error('bukan ciphertext stub');
      return Buffer.from(s.slice('dpapi-stub:'.length), 'base64').toString('utf8');
    },
  };
  const sandbox = {
    fs, path, crypto, syncVault, safeStorage, Buffer,
    app: { getPath: () => dir },
    syncVaultPath: () => path.join(dir, 'brankas-login.terenkripsi.json'),
    syncDeviceKeyPath: () => path.join(dir, 'kunci-brankas-perangkat.json'),
    syncRecoveryPath: () => path.join(dir, 'pemulihan-brankas.json'),
    syncStatus: () => ({ ok: true }),
    loadStore: () => ({ accounts: [{ id: 'acc1', serviceId: 'gmail', email: 'uji@gmail.com', name: 'Uji' }] }),
    syncServicesAll: () => [{ id: 'gmail', name: 'Gmail', url: 'https://mail.google.com' }],
    syncMarkLocalChanged: () => {},
    console,
  };
  vm.createContext(sandbox);
  const code = [
    'let syncKey = null; let syncSalt = null; let syncEntries = [];',
    'let syncLegacyNeedMaster = false;',
    'const syncPendingLogins = new Map();',
    extractFn('syncVaultExists'),
    extractFn('syncDeviceSecretLoad'),
    extractFn('syncDeviceSecretSave'),
    extractFn('syncEnsureUnlocked'),
    extractFn('syncArchivePathFor'),
    extractFn('syncStartFreshVault'),
    extractFn('syncPersistVault'),
    extractFn('syncMergeDuplicates'),
    extractFn('syncRequireUnlocked'),
    extractFn('syncCleanEntry'),
    extractFn('syncSavePending'),
    ';({',
    '  syncEnsureUnlocked, syncStartFreshVault, syncSavePending, syncArchivePathFor,',
    '  syncPendingLogins,',
    '  state: () => ({ unlocked: !!(syncKey && syncSalt), legacy: syncLegacyNeedMaster, entries: syncEntries }),',
    '  restart: () => { syncKey = null; syncSalt = null; syncEntries = []; syncLegacyNeedMaster = false; },',
    '})',
  ].join('\n');
  const api = vm.runInContext(code, sandbox);
  return { dir, api, opts: o };
}

function writeLegacyVault(dir, master, entries) {
  const fileObj = syncVault.encryptPayload({ entries: entries || [] }, master);
  const p = path.join(dir, 'brankas-login.terenkripsi.json');
  fs.writeFileSync(p, JSON.stringify(fileObj, null, 2), 'utf8');
  return fs.readFileSync(p);
}
const listArchives = (dir, prefix) => fs.readdirSync(dir).filter((f) => f.startsWith(prefix));

/* --- A: brankas lama terkunci, tanpa kunci perangkat, ada catatan
 * pemulihan Gmail lama -> fresh -> arsip utuh, pending tersimpan,
 * terbaca lagi sesudah restart. --- */
{
  const { dir, api } = makePc();
  const oldBytes = writeLegacyVault(dir, 'kata-sandi-utama-lama', [
    { id: 'e-lama', accountId: 'acc1', serviceId: 'gmail', username: 'uji@gmail.com', gmail: 'uji@gmail.com', password: 'sandi-lama', url: 'https://mail.google.com', site: 'Gmail' },
  ]);
  const recBytes = Buffer.from(JSON.stringify({ email: 'uji@gmail.com', wrapped: { x: 1 } }), 'utf8');
  fs.writeFileSync(path.join(dir, 'pemulihan-brankas.json'), recBytes);

  check('A0 brankas lama terkunci (legacyNeedMaster, belum terbuka)',
    api.syncEnsureUnlocked() === false && api.state().legacy === true && !api.state().unlocked);

  /* Login yang baru dipakai menunggu disimpan (pendingSave). */
  api.syncPendingLogins.set('acc1', {
    accountId: 'acc1', serviceId: 'gmail', username: 'uji@gmail.com',
    gmail: 'uji@gmail.com', password: 'sandi-baru-123', url: 'https://mail.google.com',
  });

  const r = api.syncStartFreshVault();
  check('A1 start-fresh ok + nama arsip bertanggal', r.ok === true && /^brankas-lama-arsip-.*\.terenkripsi\.json$/.test(r.archivedFile || ''), r.archivedFile);
  const arch = listArchives(dir, 'brankas-lama-arsip-');
  check('A2 arsip brankas lama byte-identik (sha256 sama, tidak dihapus/diubah)',
    arch.length === 1 && sha(fs.readFileSync(path.join(dir, arch[0]))) === sha(oldBytes));
  const recArch = listArchives(dir, 'pemulihan-brankas-lama-arsip-');
  check('A3 catatan pemulihan lama ikut terarsip byte-identik',
    recArch.length === 1 && sha(fs.readFileSync(path.join(dir, recArch[0]))) === sha(recBytes)
    && !fs.existsSync(path.join(dir, 'pemulihan-brankas.json')));
  check('A4 brankas baru terbuka, kosong, legacy bersih',
    api.state().unlocked && api.state().entries.length === 0 && api.state().legacy === false);

  const saved = api.syncSavePending('acc1');
  check('A5 pendingSave langsung tersimpan ke brankas baru', saved.password === 'sandi-baru-123');

  api.restart();
  const reopened = api.syncEnsureUnlocked();
  check('A6 sesudah restart brankas baru terbuka sendiri via kunci perangkat + entry terbaca',
    reopened === true && api.state().entries.length === 1
    && api.state().entries[0].password === 'sandi-baru-123'
    && api.state().entries[0].username === 'uji@gmail.com');

  const again = api.syncStartFreshVault();
  check('A7 fresh kedua saat sudah terbuka ditolak, arsip tidak bertambah',
    again.ok === false && listArchives(dir, 'brankas-lama-arsip-').length === 1);

  /* Arsip lama masih bisa dibuka HANYA dengan kata sandi utamanya. */
  const oldOpened = syncVault.decryptPayload(JSON.parse(fs.readFileSync(path.join(dir, arch[0]), 'utf8')), 'kata-sandi-utama-lama');
  let wrongThrew = '';
  try { syncVault.decryptPayload(JSON.parse(fs.readFileSync(path.join(dir, arch[0]), 'utf8')), 'salah'); } catch (e) { wrongThrew = e.message; }
  check('A8 arsip lama utuh: kata sandi utama lama membuka, yang salah = "Kata sandi salah"',
    oldOpened.payload.entries[0].password === 'sandi-lama' && wrongThrew === 'Kata sandi salah');
}

/* --- B: safeStorage tidak tersedia -> gagal jujur, vault lama
 * tidak disentuh sama sekali. --- */
{
  const { dir, api } = makePc({ encryptionAvailable: false });
  const oldBytes = writeLegacyVault(dir, 'master-lama', []);
  const r = api.syncStartFreshVault();
  check('B1 safeStorage mati: fresh gagal jujur',
    r.ok === false && /tidak disentuh/.test(r.error || ''), r.error);
  check('B2 brankas lama byte-identik, tidak ada arsip, tidak ada kunci perangkat',
    sha(fs.readFileSync(path.join(dir, 'brankas-login.terenkripsi.json'))) === sha(oldBytes)
    && listArchives(dir, 'brankas-lama-arsip-').length === 0
    && !fs.existsSync(path.join(dir, 'kunci-brankas-perangkat.json')));
}

/* --- C: brankas bisa dibuka kunci perangkat -> bukan legacy,
 * fresh ditolak, file tidak berubah. --- */
{
  const { dir, api } = makePc();
  const secret = crypto.randomBytes(32).toString('base64');
  const fileObj = syncVault.encryptPayload({ entries: [] }, secret);
  fs.writeFileSync(path.join(dir, 'brankas-login.terenkripsi.json'), JSON.stringify(fileObj, null, 2), 'utf8');
  const before = fs.readFileSync(path.join(dir, 'brankas-login.terenkripsi.json'));
  /* simpan kunci perangkat lewat jalur asli */
  const sandboxSave = api; /* syncDeviceSecretSave tidak diekspor; tulis format sama */
  void sandboxSave;
  const enc = Buffer.from('dpapi-stub:' + Buffer.from(secret, 'utf8').toString('base64'), 'utf8');
  fs.writeFileSync(path.join(dir, 'kunci-brankas-perangkat.json'),
    JSON.stringify({ encrypted: true, data: enc.toString('base64') }, null, 2), 'utf8');
  const r = api.syncStartFreshVault();
  check('C1 brankas terbuka via kunci perangkat: fresh ditolak',
    r.ok === false && /sudah terbuka/.test(r.error || ''), r.error);
  check('C2 file brankas tidak berubah, tidak ada arsip',
    sha(fs.readFileSync(path.join(dir, 'brankas-login.terenkripsi.json'))) === sha(before)
    && listArchives(dir, 'brankas-lama-arsip-').length === 0);
}

/* --- D: gagal di tengah (dekripsi kunci perangkat gagal sesudah
 * rename + tulis) -> nama file lama kembali persis. --- */
{
  /* decryptCalls: 1 = verifikasi bolak-balik sebelum rename,
   * 2 = baca ulang kunci perangkat sesudah tulis -> gagal di sini. */
  const { dir, api } = makePc({ failDecryptFromCall: 2 });
  const oldBytes = writeLegacyVault(dir, 'master-lama', [
    { id: 'e1', username: 'x@gmail.com', password: 'lama', serviceId: 'gmail', url: '', site: 'Gmail', gmail: 'x@gmail.com', accountId: '' },
  ]);
  const recBytes = Buffer.from('{"email":"x@gmail.com"}', 'utf8');
  fs.writeFileSync(path.join(dir, 'pemulihan-brankas.json'), recBytes);
  const r = api.syncStartFreshVault();
  check('D1 gagal di tengah: error jujur dikembalikan seperti semula',
    r.ok === false && /dikembalikan seperti semula/.test(r.error || ''), r.error);
  check('D2 brankas lama kembali byte-identik di nama asalnya',
    sha(fs.readFileSync(path.join(dir, 'brankas-login.terenkripsi.json'))) === sha(oldBytes)
    && listArchives(dir, 'brankas-lama-arsip-').length === 0);
  check('D3 catatan pemulihan kembali, kunci perangkat gagal terarsip (tidak dihapus)',
    sha(fs.readFileSync(path.join(dir, 'pemulihan-brankas.json'))) === sha(recBytes)
    && !fs.existsSync(path.join(dir, 'kunci-brankas-perangkat.json'))
    && listArchives(dir, 'kunci-perangkat-gagal-arsip-').length === 1
    && listArchives(dir, 'brankas-baru-gagal-arsip-').length === 1);
}

/* --- E: nama arsip unik, tidak menimpa arsip lama. --- */
{
  const { dir, api } = makePc();
  const p1 = api.syncArchivePathFor('brankas-lama-arsip');
  fs.writeFileSync(p1, 'arsip-pertama', 'utf8');
  const p2 = api.syncArchivePathFor('brankas-lama-arsip');
  check('E1 nama arsip kedua beda, arsip pertama tidak tertimpa',
    p1 !== p2 && fs.readFileSync(p1, 'utf8') === 'arsip-pertama' && !fs.existsSync(p2),
    path.basename(p1) + ' vs ' + path.basename(p2));
}

console.log(failures === 0 ? 'SEMUA UJI FUNGSIONAL LULUS' : failures + ' UJI GAGAL');
process.exit(failures === 0 ? 0 : 1);
