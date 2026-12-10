# UPDATE_REPO.md — Repo GitHub untuk auto-update

Auto-update AkunHub (v1.1.15) mengambil update dari **GitHub Releases** repo ini:

**https://github.com/369isme/AkunHub** (publik)

## Konfigurasi (sudah diganti, tidak perlu diubah lagi)

Satu-satunya tempat konfigurasi ada di **`package.json`** → `"build"` → `"publish"`:

```json
"publish": {
  "provider": "github",
  "owner": "369isme",
  "repo": "AkunHub"
}
```

| Field | Nilai |
|---|---|
| `owner` | `369isme` (akun GitHub user — sebelumnya `369isme-create`, diganti user di GitHub pada 2026-12-10) |
| `repo` | `AkunHub` |

## Catatan jujur

- Repo **publik**: auto-update bekerja tanpa token tambahan. Konsekuensinya: **kode sumber AkunHub bisa dilihat siapa saja** di GitHub.
- Kalau `owner`/`repo` diganti ke repo lain di kemudian hari, rilis harus diterbitkan di repo yang baru itu juga, dan versi yang ter-install harus sudah berisi konfigurasi yang baru — kalau tidak, tombol Update akan gagal cek update dengan pesan jujur.
- Langkah lengkap rilis ada di **`UPDATE-CARA-PAKAI.md`**.
